import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const openpyxl = null

/**
 * Build households from Wedding_Guest_Lists_v3.xlsx.
 * Master_NoAccom_Cloth is people only: one household per row, sheet counts kept,
 * no clothes rows and no room stays.
 * Master_Accom_Cloth is family then person. A garment row is created only when a
 * garment is marked. A room stay is created only when a room is named.
 * This workbook's cloth and accommodation cells are Yes/No, not garment names or
 * room names, so those imports stay empty.
 * February dates are stored as February 2027, the wedding month. The file's
 * cells came through as February 2026.
 */

const ATTENDANCE = ['siddhant', 'chagradhur', 'mehendi', 'haldi', 'sangeet', 'blue', 'lava', 'shaadi']
const FUNCTION_DATES = {
  siddhant: '2027-02-03',
  chagradhur: '2027-02-20',
  mehendi: '2027-02-20',
  haldi: '2027-02-20',
  sangeet: '2027-02-21',
  blue: '2027-02-22',
  lava: '2027-02-21',
  shaadi: '2027-02-22',
}

function attendingFor(arrival, departure, siddhantYes) {
  if (!arrival || !departure) return { siddhant: siddhantYes }
  const attending = {}
  for (const id of ATTENDANCE) {
    const date = FUNCTION_DATES[id]
    attending[id] = Boolean(date) && arrival <= date && date <= departure
  }
  return attending
}

function blankAttendance() {
  return Object.fromEntries(ATTENDANCE.map((id) => [id, null]))
}

function household(id, name, group) {
  return {
    id,
    name,
    group,
    side: '',
    mobile: '',
    intimationByCall: false,
    adultMale: null,
    adultFemale: null,
    boys: null,
    girls: null,
    attendance: blankAttendance(),
    saree: null,
    dhotiKurta: null,
    kurtaPyjama: null,
    bidai: null,
    invited: false,
    physicalInvite: 'not-done',
    onlineInvite: 'not-done',
    notes: '',
    members: [],
  }
}

function kindOf(value) {
  const text = String(value || '').trim().toLowerCase()
  if (text === 'male') return 'man'
  if (text === 'female') return 'woman'
  if (text === 'kid boy') return 'boy'
  if (text === 'kid girl') return 'girl'
  return ''
}

function countOf(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function yes(value) {
  return String(value || '').trim().toLowerCase() === 'yes'
}

function isoDate(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  if (month !== 2) return date.toISOString().slice(0, 10)
  return `2027-02-${String(day).padStart(2, '0')}`
}

function slug(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function importWorkbook(path) {
  const { default: ExcelJS } = { default: null }
  void ExcelJS
  const workbook = await load(path)
  const peopleOnly = workbook.sheet('Master_NoAccom_Cloth')
  const withStay = workbook.sheet('Master_Accom_Cloth')
  const people = []
  const clothes = []
  const stays = []

  peopleOnly.rows.forEach((row, index) => {
    const name = String(row['Name of Guest/ Gaoun'] || '').trim()
    if (!name) return
    const person = household(`guest-v3-count-${index + 2}`, name, String(row.Group || '').trim())
    person.attendance.siddhant = countOf(row['Sidhant (03-Feb)'])
    person.attendance.lava = countOf(row['Lava Bhujai & Kumram (21-Feb)'])
    person.attendance.shaadi = countOf(row['Shubh Vivah (22-Feb)'])
    people.push(person)
  })

  const families = new Map()
  withStay.rows.forEach((row, index) => {
    const name = String(row['Name of Guest/ Gaoun'] || '').trim()
    const group = String(row.Group || '').trim()
    if (!name || !group) return
    if (!families.has(group)) {
      const family = household(`guest-v3-family-${slug(group)}`, group, group)
      families.set(group, family)
      people.push(family)
    }
    const kind = kindOf(row['Male/Female/Kid Boy/Kid Girl'])
    const member = {
      id: `guest-v3-person-${index + 2}`,
      name,
      kind: kind || 'man',
      side: '',
      arrival: isoDate(row['Arrival Date']),
      departure: isoDate(row['Departure Date']),
      attending: attendingFor(isoDate(row['Arrival Date']), isoDate(row['Departure Date']), yes(row['Sidhant (03-Feb)'])),
      arrived: false,
      clothes: [],
    }
    families.get(group).members.push(member)
    const garment = String(row.Garment || row.Clothes || row['Cloth'] || '').trim()
    if (garment && garment.toLowerCase() !== 'yes' && garment.toLowerCase() !== 'no') {
      clothes.push({ memberId: member.id, garment })
      member.clothes.push(garment)
    }
    const room = String(row.Room || row['Room Assigned'] || '').trim()
    if (room && room.toLowerCase() !== 'yes' && room.toLowerCase() !== 'no') {
      stays.push({ memberId: member.id, room })
    }
  })

  return {
    people,
    clothes,
    stays,
    sheets: {
      Master_NoAccom_Cloth: {
        mode: 'people-only',
        households: peopleOnly.rows.filter((row) => String(row['Name of Guest/ Gaoun'] || '').trim()).length,
        namedPeople: 0,
        clothes: 0,
        rooms: 0,
      },
      Master_Accom_Cloth: {
        mode: 'clothes-and-rooms',
        households: families.size,
        namedPeople: withStay.rows.filter((row) => String(row['Name of Guest/ Gaoun'] || '').trim()).length,
        clothes: clothes.length,
        rooms: stays.length,
      },
    },
  }
}

async function load(path) {
  const { Workbook } = await import('exceljs').catch(() => ({ Workbook: null }))
  if (Workbook) {
    const book = new Workbook()
    await book.xlsx.readFile(path)
    return {
      sheet(name) {
        const sheet = book.getWorksheet(name)
        const header = sheet.getRow(1).values.slice(1).map((cell) => String(cell ?? '').trim())
        const rows = []
        sheet.eachRow((row, number) => {
          if (number === 1) return
          const record = {}
          header.forEach((key, index) => {
            record[key] = row.getCell(index + 1).value
          })
          rows.push(record)
        })
        return { rows }
      },
    }
  }
  const py = await pythonRows(path)
  return {
    sheet(name) {
      return { rows: py[name] || [] }
    },
  }
}

function pythonRows(path) {
  return new Promise((resolve, reject) => {
    void openpyxl
    const { spawn } = require('node:child_process')
    const child = spawn('python3', ['-c', PYTHON, path], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    child.stdout.on('data', (chunk) => {
      out += chunk
    })
    child.stderr.on('data', (chunk) => {
      err += chunk
    })
    child.on('close', (code) => {
      if (code !== 0) reject(new Error(err || `python ${code}`))
      else resolve(JSON.parse(out))
    })
  })
}

const PYTHON = `
import json, sys, datetime
import openpyxl
wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
out = {}
for name in wb.sheetnames:
    ws = wb[name]
    header = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
    rows = []
    for raw in ws.iter_rows(min_row=2, values_only=True):
        record = {}
        for key, value in zip(header, raw):
            if isinstance(value, datetime.datetime):
                record[key] = value.strftime("%Y-%m-%d")
            else:
                record[key] = value
        rows.append(record)
    out[name] = rows
print(json.dumps(out))
`

const source = process.argv[2]
const target = process.argv[3]
if (source) {
  const imported = await importWorkbook(source)
  if (target) await writeFile(target, `${JSON.stringify(imported.people, null, 2)}\n`)
  console.log(JSON.stringify(imported.sheets, null, 2))
  console.log('households', imported.people.length)
  console.log('named', imported.people.reduce((sum, person) => sum + person.members.length, 0))
  console.log('clothes', imported.clothes.length)
  console.log('rooms', imported.stays.length)
}
