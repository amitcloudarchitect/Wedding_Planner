import test from 'node:test'
import assert from 'node:assert/strict'
import { SignJWT,generateKeyPair } from 'jose'
import { verifyPhone,projectId } from '../coordinator.mjs'

const {publicKey,privateKey} = await generateKeyPair('RS256')
const now = Math.floor(Date.now()/1000)
const claims = {
  sub:'user', phone_number:'+12025550111', firebase:{sign_in_provider:'phone'},
  iss:'https://securetoken.google.com/'+projectId, aud:projectId,
  auth_time:now, iat:now, exp:now+3600
}
const sign = changes => new SignJWT({...claims,...changes}).setProtectedHeader({alg:'RS256'}).sign(privateKey)
test('recent phone verification',async()=>{
  assert.equal((await verifyPhone(await sign({}),publicKey)).phone,claims.phone_number)
})
for (const [name,changes] of Object.entries({
  expired:{exp:now-1}, refreshed:{auth_time:now-3700}, unrelated:{aud:'other'},
  password:{firebase:{sign_in_provider:'password'}}, tenant:{firebase:{...claims.firebase,tenant:'other'}},
  missing:{phone_number:undefined}
})) test('reject '+name, async()=>assert.rejects(verifyPhone(await sign(changes),publicKey)))
