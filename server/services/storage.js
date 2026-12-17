
const fs = require('node:fs/promises')
const path = require('node:path')

const dataDirectory = path.join(__dirname, '..', 'data')

async function readData(filename) {
  const filePath = path.join(dataDirectory, filename)
  const content = await fs.readFile(filePath, 'utf8')
  return JSON.parse(content)
}

async function writeData(filename, data) {
  const filePath = path.join(dataDirectory, filename)

  await fs.writeFile(
    filePath,
    JSON.stringify(data, null, 2),
    'utf8'
  )
}

module.exports = { readData, writeData }
