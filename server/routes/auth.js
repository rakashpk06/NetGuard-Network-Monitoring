const express=require('express')
const crypto=require('node:crypto')
const {promisify}=require('node:util')
const {readData,writeData}=require('../services/storage')
const {createToken}=require('../middleware/auth')
const router=express.Router()
const scrypt=promisify(crypto.scrypt)
const FILE='users.json'
async function users(){try{const x=await readData(FILE);return Array.isArray(x)?x:[]}catch{await writeData(FILE,[]);return []}}
const safe=u=>({id:u.id,username:u.username,email:u.email,role:u.role})

router.post('/register',async(req,res,next)=>{
 try{
  const username=String(req.body?.username||'').trim(), email=String(req.body?.email||'').trim().toLowerCase(), password=String(req.body?.password||'')
  if(!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return res.status(400).json({message:'Username must be 3–24 characters using letters, numbers or underscores.'})
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({message:'Enter a valid email address.'})
  if(password.length<8||password.length>128) return res.status(400).json({message:'Password must contain 8–128 characters.'})
  const list=await users()
  if(list.some(u=>u.username.toLowerCase()===username.toLowerCase()||u.email===email)) return res.status(409).json({message:'Username or email already registered.'})
  const salt=crypto.randomBytes(16).toString('hex'), passwordHash=(await scrypt(password,salt,64)).toString('hex')
  const user={id:crypto.randomUUID(),username,email,salt,passwordHash,role:list.length===0?'Administrator':'User',createdAt:new Date().toISOString()}
  list.push(user); await writeData(FILE,list)
  res.status(201).json({token:createToken(user),user:safe(user)})
 }catch(e){next(e)}
})

router.post('/login',async(req,res,next)=>{
 try{
  const identity=String(req.body?.username||'').trim().toLowerCase(), password=String(req.body?.password||'')
  const user=(await users()).find(u=>u.username.toLowerCase()===identity||u.email===identity)
  if(!user) return res.status(401).json({message:'Invalid username/email or password.'})
  const hash=await scrypt(password,user.salt,64), stored=Buffer.from(user.passwordHash,'hex')
  if(stored.length!==hash.length||!crypto.timingSafeEqual(stored,hash)) return res.status(401).json({message:'Invalid username/email or password.'})
  res.json({token:createToken(user),user:safe(user)})
 }catch(e){next(e)}
})
module.exports=router
