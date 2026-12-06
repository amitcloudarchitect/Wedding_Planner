import guests from './data/guests.json'
import { createFoodMenu } from './data/food-menu'
import { createRituals } from './data/rituals'
import type {
  KapdaItem,
  Person,
  PlannerData,
  TrackedItem,
  WeddingFunction,
} from './types'
import { blankAttendance } from './format'

/**
 * First-visit seed.
 * Shaadi is 22 February 2027 (Amit, the online card, and the guest sheet).
 * The ceremony venue is The Golden Lotus from the online card.
 * Mehendi, haldi, sangeet, and lava bhujai use Mallik Niwas, the card's
 * pre-wedding venue. Siddhant stays at Kalibari Temple, booking done.
 * Guests are the Ghar, Delhi Based, and Havibhouar sheets plus individual
 * MASTER rows. The three starred summary rows are not imported again.
 */

interface GuestRow {
  id: string
  name: string
  group: string
  mobile: string
  intimationByCall: boolean
  adultMale: number | null
  adultFemale: number | null
  boys: number | null
  girls: number | null
  preSiddhant: number | null
  siddhant: number | null
  postSiddhant: number | null
  chagradhur: number | null
  sheetCombined: number | null
  shaadi: number | null
  postVivah: number | null
  bidai: number | null
  saree: number | null
  dhotiKurta: number | null
  kurtaPyjama: number | null
}

const PREWEDDING =
  'Mallik Niwas, H. No 82, Bhupender Nagar, Dwarka Vihar, Kakrola Road, Najafgarh, New Delhi - 110043'

const GOLDEN_LOTUS =
  'The Golden Lotus, Gate No. 11, Dhoolsiras Road, opposite Yashobhoomi, Sector 29 Dwarka, Delhi 110077. Landmark: Opposite Yashobhoomi (India International Convention & Expo Centre)'

function item(id: string, name: string, quantity = ''): TrackedItem {
  return { id, name, quantity, notes: '', status: 'not-done' }
}

export function blueFunction(): WeddingFunction {
  return fn(
    'blue',
    'ब्लू डे',
    'Blue Day',
    '2027-02-22',
    'Morning',
    '',
    'not-done',
    'The morning of the shaadi day, 22 February 2027. Dress is all shades of blue. The card did not name a separate venue.',
  )
}

function fn(
  id: WeddingFunction['id'],
  nameHindi: string,
  nameEnglish: string,
  date: string,
  time: string,
  venue: string,
  venueBooking: WeddingFunction['venueBooking'],
  note: string,
): WeddingFunction {
  return {
    id,
    nameHindi,
    nameEnglish,
    date,
    time,
    venue,
    venueBooking,
    note,
    headcountOverride: null,
  }
}

const GARMENTS: { key: 'saree' | 'dhotiKurta' | 'kurtaPyjama'; label: string }[] = [
  { key: 'saree', label: 'Saree' },
  { key: 'dhotiKurta', label: 'Dhoti Kurta' },
  { key: 'kurtaPyjama', label: 'Kurta Pyjama' },
]

export function createSeed(): PlannerData {
  const people: Person[] = (guests as GuestRow[]).map((row) => {
    const attendance = blankAttendance()
    attendance.preSiddhant = row.preSiddhant
    attendance.siddhant = row.siddhant
    attendance.postSiddhant = row.postSiddhant
    attendance.chagradhur = row.chagradhur
    attendance.sheetCombined = row.sheetCombined
    attendance.shaadi = row.shaadi
    attendance.postVivah = row.postVivah
    return {
      id: row.id,
      name: row.name,
      group: row.group,
      side: '',
      mobile: row.mobile,
      intimationByCall: row.intimationByCall,
      adultMale: row.adultMale,
      adultFemale: row.adultFemale,
      boys: row.boys,
      girls: row.girls,
      attendance,
      saree: row.saree,
      dhotiKurta: row.dhotiKurta,
      kurtaPyjama: row.kurtaPyjama,
      bidai: row.bidai,
      invited: false,
      physicalInvite: 'not-done',
      onlineInvite: 'not-done',
      notes: '',
      members: [],
    }
  })

  const kapda: KapdaItem[] = []
  for (const person of people) {
    for (const garment of GARMENTS) {
      const quantity = person[garment.key]
      if (typeof quantity === 'number' && quantity > 0) {
        kapda.push({
          id: `kapda-${person.id}-${garment.key}`,
          personId: person.id,
          memberId: '',
          personName: '',
          garment: garment.label,
          quantity,
          status: 'not-done',
          notes: '',
        })
      }
    }
  }

  const rooms: PlannerData['rooms'] = [
    ['82-1F-GR', 'H No. 82 1st Floor Guest Room'],
    ['82-1F-SR', 'H No. 82 1st Floor Sumit Room'],
    ['82-1F-AR', 'H No. 82 1st Floor Amit Room'],
    ['82-1F-MR', 'H No. 82 1st Floor Mummy Room'],
    ['82-1F-HL', 'H No. 82 1st Floor Hall'],
    ['83-1F-AR', 'H No. 83 1st Floor Anjali Room'],
    ['83-1F-CR', 'H No. 83 1st Floor Chachi Room'],
    ['83-1F-GR', 'H No. 83 1st Floor Guest Room'],
    ['83-2F-PR', 'H No. 83 2nd Floor Pooja Room'],
    ['83-GF-GR', 'H No. 83 Ground Floor Guest Room'],
  ].map(([code, name]) => ({
    id: `room-${code}`,
    code,
    name,
    notes: '',
    stays: [],
  }))

  return {
    couple: {
      lineHindi: 'सौ. अदिति संग चि. शिवेश',
      bride: 'Aditi',
      groom: 'Shivesh',
      brideParents: 'Daughter of Smt. Kanchan Mallik & Shri Ganesh Chandra Mallik',
      groomParents: 'Son of Smt. Kishori Das & Dr. Nirmal Kumar Das',
      city: 'New Delhi',
      tradition: 'Mithila',
      blessing: 'अहाँक उपस्थिति एवं वर-वधू के स्नेहिल आशीर्वादक आकांक्षी',
      hosts: 'श्री महानन्द मल्लिक एवं समस्त मल्लिक परिवार',
      hostPlace: 'रतनपुर, दरभंगा, बिहार',
      phones: '9968098073, 7836020405',
    },
    functions: [
      fn(
        'siddhant',
        'सिद्दान्त',
        'Siddhant',
        '2027-02-03',
        '',
        'Kalibari Temple',
        'done',
        'शुभ सिद्दान्त. The venue booking is done.',
      ),
      fn(
        'mehendi',
        'मेहंदी',
        'Mehendi',
        '2027-02-20',
        '3:00 PM onwards',
        PREWEDDING,
        'not-done',
        'Mehendi ki lakeerein, stories untold, a beautiful forever waiting to unfold.',
      ),
      fn(
        'haldi',
        'हल्दी',
        'Haldi',
        '2027-02-20',
        '10:00 AM onwards',
        PREWEDDING,
        'not-done',
        'A little yellow, a little pyaar, a day full of khushiyan beshumaar.',
      ),
      fn(
        'sangeet',
        'संगीत',
        'Sangeet',
        '2027-02-21',
        '2:00 PM onwards',
        PREWEDDING,
        'not-done',
        'Thoda Bollywood, thoda desi pyaar, a night of dancing under the stars.',
      ),
      blueFunction(),
      fn(
        'lava',
        'लावा-भुजाई',
        'Lava Bhujai',
        '2027-02-21',
        '',
        PREWEDDING,
        'not-done',
        'Pyaari si rasmein, apno ka dulaar. कुमरम-भोर is part of this evening. The card did not give a time.',
      ),
      fn(
        'shaadi',
        'शुभ विवाह',
        'Shubh Vivah',
        '2027-02-22',
        '7:00 PM onwards',
        GOLDEN_LOTUS,
        'not-done',
        'The marriage. Baarat swagat, pritibhoj, and shubh vivaah are listed on this page.',
      ),
    ],
    extraEvents: [
      {
        id: 'preSiddhant',
        label: 'Pre Siddhant',
        date: '',
        hint: 'The guest sheet has this column and no date.',
      },
      {
        id: 'postSiddhant',
        label: 'Post Siddhant',
        date: '',
        hint: 'The guest sheet has this column and no date.',
      },
      {
        id: 'chagradhur',
        label: 'Chagradhur',
        date: '2027-02-20',
        hint: 'Dated 20 February 2027 on the guest sheet.',
      },
      {
        id: 'sheetCombined',
        label: 'Haldi / Sangeet / Kumram (sheet)',
        date: '2027-02-21',
        hint: 'One combined column on the guest sheet, dated 21 February 2027. The card splits these into haldi on the 20th and sangeet with lava bhujai on the 21st.',
      },
      {
        id: 'postVivah',
        label: 'Post Vivah',
        date: '2027-02-23',
        hint: 'Dated 23 February 2027 on the guest sheet.',
      },
    ],
    siddhant: {
      brideSide: null,
      groomSide: null,
      estimatedGuests: null,
      masala: [
        'Kaju',
        'Kishmish',
        'Chuarah',
        'Makhan',
        'Nariyal',
        'Badam',
        'Mishri',
        'Moongfali',
        'Toffee',
        'Saunf',
        'Badi elaichi',
        'Choti elaichi',
        'Laung',
        'Daal chini',
      ].map((name) => item(`masala-${name.toLowerCase().replace(/\s+/g, '-')}`, name)),
      snacks: [
        item('snack-samosa', 'Samosa', '1'),
        item('snack-kachori', 'Kachori', '1'),
        item('snack-gulab-jamun', 'Gulab jamun'),
        item('snack-kalakand', 'Kalakand'),
      ],
      stickerFinal: 'not-done',
      stickerPrint: 'not-done',
      invitation: 'not-done',
    },
    shaadiGuests: {
      brideSide: null,
      groomSide: null,
      estimatedGuests: null,
    },
    people,
    kapda,
    halwai: { from: '2027-02-20', to: '2027-02-25', days: createFoodMenu(), menuSeeded: true },
    rooms,
    saman: [],
    haldiPurchase: [],
    haldiDecor: [],
    mehendiPurchase: [],
    mehendiDecor: [],
    sangeetPrep: [],
    lavaPrep: [],
    bluePrep: [],
    tent: {
      from: '',
      to: '',
      chairs: null,
      bedSheets: null,
      pillows: null,
      blankets: null,
      items: [],
    },
    schedule: [
      { id: 'sch-baarat', label: 'Baarat Swagat', time: '7:00 PM' },
      { id: 'sch-pritibhoj', label: 'Pritibhoj', time: '8:30 PM' },
      { id: 'sch-vivaah', label: 'Shubh Vivaah', time: '10:00 PM' },
    ],
    dressCode: 'All shades of blue (mandatory)',
    onlineCard: 'done',
    physicalCard: 'not-done',
    rituals: createRituals(),
    ritualGroups: [],
  }
}
