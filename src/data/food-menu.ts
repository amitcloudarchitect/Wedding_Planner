import type { HalwaiDay, MenuMeal } from '../types'

function day(date: string, meals: [string, string[]][]): HalwaiDay {
  const rows: MenuMeal[] = meals.map(([meal, items], index) => ({
    id: `meal-${date}-${index + 1}`,
    meal,
    items,
  }))
  return {
    id: `menu-${date}`,
    date,
    people: null,
    meals: rows,
    menu: rows.map((meal) => `${meal.meal}: ${meal.items.join(', ')}`).join('\n'),
  }
}

/** Menus from the food-menu sheets, 20–25 February 2027. Headcount is not copied from those sheets. */
export function createFoodMenu(): HalwaiDay[] {
  return [
    day('2027-02-20', [
      ['Breakfast', ['Aloo Paratha', 'Roti', 'Green Chutney', 'Aloo Patta Gobhi Matar', 'Dahi']],
      ['Lunch', ['Chawal', 'Daal', 'Roti', 'Kela Kofta', 'Aloo Seem Bhujia', 'Papad', 'Salad', 'Achar']],
      ['Dinner', ['Chicken', 'Matar Paneer', 'Aloo Gobhi Bhujia', 'Roti', 'Chawal', 'Salad']],
    ]),
    day('2027-02-21', [
      ['Breakfast', ['Daal ke parathe', 'Roti', 'Kheer', 'Aloo Matar', 'Dahi', 'Achar']],
      ['Lunch', ['Chawal', 'Dal', 'Roti', 'Ghiya Chana', 'Aloo Kathal/ Gajar Matar', 'Pakoda (Aloo, kela, baigan)', 'Papad', 'Dahi', 'Salad', 'Aachar']],
      ['Dinner', ['Shahi Panner', 'Mix Veg', 'Daal Tadka', 'Saag', 'Kadhi-bari', 'Jeera Rice', 'Puri', 'Roti', 'Papad', 'Pakoda (Aloo, kela, baigan)', 'Dahi', 'Gulab Jamun', 'Rasgulla']],
    ]),
    day('2027-02-22', [
      ['Breakfast', ['Chole', 'Beans aloo bhujia', 'Puri', 'Roti', 'Jalebi', 'Dahi', 'Achar']],
      ['Lunch', ['Chawal', 'Dal', 'Roti', 'Aloo gobhi matar', 'Dahi baigan', 'Pakoda (Aloo, kela, baigan)', 'Papad', 'Jimikand Chutney', 'Dahi', 'Salad', 'Aachar']],
    ]),
    day('2027-02-23', [
      ['Breakfast', ['Chole Bhature', 'Roti', 'Dahi', 'Achar']],
      ['Lunch', ['Chawal', 'Dal', 'Roti', 'Soya Bean aloo', 'Mix Veg', 'Pakoda (Aloo, kela, baigan)', 'Papad', 'Dahi', 'Salad', 'Aachar']],
      ['Dinner', ['Shahi Paneer', 'Dal Tadka', 'Aloo gobhi fry', 'Jeera Rice', 'Papad', 'Roti', 'Aachar']],
    ]),
    day('2027-02-24', [
      ['Breakfast', ['Matar Kachori', 'Roti', 'Aloo Bhandare wali sabzi', 'Dahi', 'Achar']],
      ['Lunch', ['Chawal', 'Mutton', 'Roti', 'Papad', 'Dahi', 'Salad', 'Aachar']],
      ['Dinner', ['Chawal', 'Dal', 'Aloo Chana', 'Baigan Badi', 'Roti', 'Dahi']],
    ]),
    day('2027-02-25', [
      ['Breakfast', ['Methi Paratha', 'Aloo Beans', 'Tamatar Chatni', 'Dahi', 'Achar']],
      ['Lunch', ['Chawal', 'Dal', 'Kadhi-Bari', 'Roti', 'Matar Paneer', 'Pakoda (Aloo, kela, baigan)', 'Dahi', 'Rasgulla', 'Papad']],
      ['Dinner', ['Roti', 'Puri', 'Malai Kofta', 'Matar Mashroom', 'Dahi']],
    ]),
  ]
}
