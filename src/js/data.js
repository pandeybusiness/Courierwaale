// no = carriers refuse it, ask = needs papers or a special service, yes = fine when packed well.
export const ITEMS = [
  ['Fireworks and crackers', 'no', 'Explosive. No courier or airline takes it.'],
  ['Petrol, diesel and lighter fuel', 'no', 'Flammable liquid.'],
  ['Gas cylinder', 'no', 'Compressed gas.'],
  ['Deodorant and spray cans', 'no', 'Aerosols are pressurised and flammable, so most services refuse them.'],
  ['Matches and lighters', 'no', 'Can catch fire in transit.'],
  ['Cash and currency', 'no', 'Use a bank transfer.'],
  ['Guns, ammunition and replicas', 'no', 'Not carried, toy replicas included.'],
  ['Narcotics', 'no', 'Illegal to send.'],
  ['Cigarettes, tobacco and vapes', 'no', 'Refused by most carriers and stopped at customs.'],
  ['Alcohol', 'no', 'Needs licences that a personal parcel does not have.'],
  ['Live animals', 'no', 'Couriers do not carry them.'],
  ['Ivory, fur and wildlife products', 'no', 'Banned under wildlife law.'],
  ['Acid and strong chemicals', 'no', 'Corrosive goods are dangerous goods.'],
  ['Loose lithium batteries and power banks', 'no', 'A fire risk in the air. Most services refuse them loose.'],
  ['Mobile phone', 'ask', 'The battery must stay inside the phone. Some countries limit used phones.'],
  ['Laptop', 'ask', 'Battery must stay fitted. Keep the bill and serial number ready.'],
  ['Medicines', 'ask', 'Usually needs a prescription and the bill. Rules change by country.'],
  ['Perfume', 'ask', 'Contains alcohol, so it needs a service that accepts it.'],
  ['Gold, silver and jewellery', 'ask', 'High value. Many carriers refuse it or cap the cover.'],
  ['Passport', 'ask', 'Accepted on selected services. Tell us before you come.'],
  ['Homemade food and pickles', 'ask', 'Oil leaks and food rules are the problem. Seal it well and ask first.'],
  ['Sweets and dry snacks', 'ask', 'Fine within India. Abroad, some countries stop milk sweets.'],
  ['Ghee and cooking oil', 'ask', 'Liquids need sealed tins and a carrier that agrees.'],
  ['Spices and masala', 'ask', 'Factory-sealed packs travel best. Some countries restrict them.'],
  ['Seeds and plants', 'ask', 'Needs a plant health certificate for most countries.'],
  ['Cosmetics and creams', 'ask', 'Creams usually pass. Nail polish and sprays do not.'],
  ['Paintings and antiques', 'ask', 'Old art can need a non-antiquity certificate to leave India.'],
  ['Machine parts', 'ask', 'Drain all oil first. Heavy parts may go as cargo.'],
  ['Electronics without battery', 'yes', 'Pack with foam on all sides and keep the bill.'],
  ['Documents and certificates', 'yes', 'Use a stiff, waterproof envelope.'],
  ['Clothes and sarees', 'yes', 'Wash used clothes, then seal in plastic.'],
  ['Books', 'yes', 'Heavy for their size, so use small, strong boxes.'],
  ['Shoes', 'yes', 'Clean the soles. Some countries check for soil.'],
  ['Toys without battery', 'yes', 'Pack like any parcel.'],
  ['Steel utensils', 'yes', 'Wrap each piece so they do not rub.'],
  ['Glass and crockery', 'yes', 'Double box it and mark it fragile. Ask about breakage cover.'],
  ['Rakhi', 'yes', 'Goes in an envelope. Leave out sweets when sending abroad.'],
  ['Artificial jewellery', 'yes', 'Declare it as imitation jewellery on the invoice.'],
  ['Bedsheets and curtains', 'yes', 'Vacuum bags cut the volume weight.'],
  ['Product samples', 'yes', 'Give them a true value on the invoice, even if free.'],
];

export function papers(what, where) {
  const l = where === 'india'
    ? ['Photo ID of the sender', 'Full address, PIN code and phone number of both sides']
    : ['Photo ID and address proof of the sender, such as Aadhaar or passport', 'Full address and local phone number of the receiver', what === 'docs' ? 'A one line description of the papers inside' : 'Invoice listing every item with its value'];
  if (what === 'gift' && where !== 'india') l.push('A note that the goods are a gift and not for sale');
  if (what === 'goods') l.push(...(where === 'india' ? ['Tax invoice with GSTIN', 'E-way bill when the goods value crosses the GST limit'] : ['Import Export Code (IEC)', 'GST details and LUT or tax payment details', 'Packing list with weight and size of each box', 'HSN code for every product']));
  if (what === 'medicine') l.push('Doctor\'s prescription in the name of the receiver', 'Pharmacy bill');
  return l;
}

export const CARRIERS = {
  FedEx: { test: /^(\d{12}|\d{15}|\d{20})$/, url: (n) => `https://www.fedex.com/fedextrack/?trknbr=${n}` },
  DHL: { test: /^(\d{10}|JD\d{16,20})$/i, url: (n) => `https://www.dhl.com/in-en/home/tracking.html?tracking-id=${n}&submit=1` },
  UPS: { test: /^1Z[0-9A-Z]{16}$/i, url: (n) => `https://www.ups.com/track?loc=en_IN&tracknum=${n}` },
  Aramex: { test: /^\d{11}$/, url: (n) => `https://www.aramex.com/track/results?ShipmentNumber=${n}` },
  Delhivery: { test: /^\d{13,14}$/, url: (n) => `https://www.delhivery.com/track-v2/package/${n}` },
};
