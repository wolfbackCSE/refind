/**
 * Static Division > District > Area hierarchy (Bangladesh).
 * Areas are suggestions; users may also type any area / specific location.
 */
export const DIVISIONS: Record<string, { center: [number, number]; districts: string[] }> = {
  Dhaka: {
    center: [23.8103, 90.4125],
    districts: [
      "Dhaka", "Gazipur", "Narayanganj", "Tangail", "Narsingdi", "Manikganj", "Munshiganj",
      "Kishoreganj", "Faridpur", "Gopalganj", "Madaripur", "Rajbari", "Shariatpur",
    ],
  },
  Chattogram: {
    center: [22.3569, 91.7832],
    districts: [
      "Chattogram", "Cox's Bazar", "Cumilla", "Feni", "Noakhali", "Lakshmipur", "Chandpur",
      "Brahmanbaria", "Rangamati", "Khagrachhari", "Bandarban",
    ],
  },
  Rajshahi: {
    center: [24.3745, 88.6042],
    districts: ["Rajshahi", "Bogura", "Pabna", "Sirajganj", "Natore", "Naogaon", "Chapainawabganj", "Joypurhat"],
  },
  Khulna: {
    center: [22.8456, 89.5403],
    districts: ["Khulna", "Jashore", "Satkhira", "Bagerhat", "Kushtia", "Chuadanga", "Meherpur", "Magura", "Narail", "Jhenaidah"],
  },
  Barishal: {
    center: [22.701, 90.3535],
    districts: ["Barishal", "Bhola", "Patuakhali", "Pirojpur", "Jhalokati", "Barguna"],
  },
  Sylhet: {
    center: [24.8949, 91.8687],
    districts: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  },
  Rangpur: {
    center: [25.7439, 89.2752],
    districts: ["Rangpur", "Dinajpur", "Kurigram", "Gaibandha", "Lalmonirhat", "Nilphamari", "Thakurgaon", "Panchagarh"],
  },
  Mymensingh: {
    center: [24.7471, 90.4203],
    districts: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
  },
};

export const AREAS: Record<string, string[]> = {
  Dhaka: [
    "Dhanmondi", "Gulshan", "Banani", "Uttara", "Mirpur", "Mohammadpur", "Motijheel", "Farmgate",
    "Tejgaon", "Badda", "Rampura", "Bashundhara", "Old Dhaka", "Shahbagh", "Kawran Bazar",
    "Malibagh", "Khilgaon", "Jatrabari", "Savar", "Airport", "Kamalapur", "Gabtoli",
  ],
  Gazipur: ["Tongi", "Joydebpur", "Konabari", "Kaliakoir", "Board Bazar"],
  Narayanganj: ["Narayanganj Sadar", "Fatullah", "Siddhirganj", "Rupganj"],
  Chattogram: [
    "Agrabad", "GEC Circle", "Khulshi", "Pahartali", "Nasirabad", "Halishahar", "Chawkbazar",
    "Patenga", "Oxygen", "Bahaddarhat", "Muradpur", "Dampara",
  ],
  "Cox's Bazar": ["Kolatoli", "Laboni Beach", "Inani", "Teknaf", "Ramu"],
  Cumilla: ["Kandirpar", "Race Course", "Bagichagaon"],
  Sylhet: ["Zindabazar", "Ambarkhana", "Uposhohor", "Amberkhana", "Bondor Bazar", "Subid Bazar"],
  Rajshahi: ["Shaheb Bazar", "Boalia", "Motihar", "Kazla", "Rajpara"],
  Khulna: ["Sonadanga", "Daulatpur", "Khalishpur", "Boyra", "Shibbari"],
  Barishal: ["Band Road", "Nathullabad", "Sadar Road", "Launch Terminal"],
  Rangpur: ["Jahaj Company More", "Dhap", "Modern More", "Station Road"],
  Mymensingh: ["Ganginarpar", "Charpara", "Maskanda", "Town Hall"],
};

export function districtsOf(division: string): string[] {
  return DIVISIONS[division]?.districts ?? [];
}

export function areasOf(district: string): string[] {
  return AREAS[district] ?? [];
}

export function isValidDivisionDistrict(division: string, district: string): boolean {
  return districtsOf(division).includes(district);
}

export const DIVISION_NAMES = Object.keys(DIVISIONS);
export const DEFAULT_CENTER: [number, number] = [23.685, 90.3563];
