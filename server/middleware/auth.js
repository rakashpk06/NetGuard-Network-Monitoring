const crypto = require('node:crypto')
const SECRET = process.env.NETGUARD_AUTH_SECRET || 'development-secret-change-before-deployment'
const TTL = 8 * 60 * 60

function createToken(user) {
  const payload = Buffer.from(JSON.stringify({sub:user.id,username:user.username,role:user.role,exp:Math.floor(Date.now()/1000)+TTL})).toString('base64url')
  const signature = crypto.createHmac('sha256',SECRET).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function authenticate(req,res,next) {
  const header=req.headers.authorization || ''
  const token=header.startsWith('Bearer ')?header.slice(7):''
  const parts=token.split('.')
  if(parts.length!==2) return res.status(401).json({message:'Please sign in to continue.'})
  const expected=crypto.createHmac('sha256',SECRET).update(parts[0]).digest()
  const supplied=Buffer.from(parts[1],'base64url')
  if(expected.length!==supplied.length || !crypto.timingSafeEqual(expected,supplied)) return res.status(401).json({message:'Invalid session token.'})
  try {
    const payload=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'))
    if(!payload.sub || !payload.exp || payload.exp<Math.floor(Date.now()/1000)) return res.status(401).json({message:'Session expired. Please sign in again.'})
    req.user=payload; next()
  } catch { return res.status(401).json({message:'Invalid session token.'}) }
}
module.exports={createToken,authenticate}
