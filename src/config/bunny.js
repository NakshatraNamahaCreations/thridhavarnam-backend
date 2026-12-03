// Bunny.net Storage + CDN configuration.
//
// Storage API docs: https://docs.bunny.net/reference/storage-api
// Uploads are a PUT to:
//   https://<STORAGE_HOST>/<STORAGE_ZONE>/<path>
// with header `AccessKey: <STORAGE_PASSWORD>`. The file is then served
// over the attached Pull Zone at `https://<PULL_ZONE_HOST>/<path>`.
//
// STORAGE_HOST varies by region — the default `storage.bunnycdn.com` is
// the FA (Falkenstein) endpoint. Regional storage zones use a prefixed
// hostname shown on the zone's "FTP & API Access" panel, e.g.
// `sg.storage.bunnycdn.com` for Singapore.
const axios = require('axios')

const STORAGE_HOST = process.env.BUNNY_STORAGE_HOST || 'storage.bunnycdn.com'
const STORAGE_ZONE = process.env.BUNNY_STORAGE_ZONE || ''
const STORAGE_PASSWORD = process.env.BUNNY_STORAGE_PASSWORD || ''
const PULL_ZONE_HOST = process.env.BUNNY_PULL_ZONE_HOST || ''

const isConfigured = () =>
  Boolean(STORAGE_ZONE && STORAGE_PASSWORD && PULL_ZONE_HOST)

// PUT a buffer to Bunny Storage at the given path (no leading slash).
// Returns the public CDN URL once the upload succeeds.
async function uploadBuffer(path, buffer, contentType) {
  const url = `https://${STORAGE_HOST}/${STORAGE_ZONE}/${path}`
  await axios.put(url, buffer, {
    headers: {
      AccessKey: STORAGE_PASSWORD,
      'Content-Type': contentType || 'application/octet-stream',
    },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  })
  return `https://${PULL_ZONE_HOST}/${path}`
}

// DELETE a path from Bunny Storage. Idempotent-ish — 404s are swallowed
// so re-running cleanups doesn't throw.
async function deletePath(path) {
  const url = `https://${STORAGE_HOST}/${STORAGE_ZONE}/${path}`
  try {
    await axios.delete(url, { headers: { AccessKey: STORAGE_PASSWORD } })
  } catch (err) {
    if (err?.response?.status === 404) return
    throw err
  }
}

module.exports = {
  isConfigured,
  uploadBuffer,
  deletePath,
  STORAGE_HOST,
  STORAGE_ZONE,
  PULL_ZONE_HOST,
}
