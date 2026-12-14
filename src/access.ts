let token = ''
let until = 0
export function canEdit() {
  return Boolean(token && Date.now() < until)
}
export function editHeaders(): Record<string,string> {
  return canEdit() ? { Authorization: 'Bearer ' + token } : {}
}
export function authorize(value: string, expiry: number) {
  token = value
  until = expiry
}
export function requireSignIn() {
  window.dispatchEvent(new Event('planner-login'))
}
