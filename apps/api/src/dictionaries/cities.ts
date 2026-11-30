export interface LocalizedName {
  uk: string;
  en: string;
}

export interface District {
  key: string;
  name: LocalizedName;
}

export interface City {
  key: string;
  name: LocalizedName;
  districts: District[];
}

export const CITIES: City[] = [
  {
    key: 'kyiv',
    name: { uk: 'Київ', en: 'Kyiv' },
    districts: [
      {
        key: 'holosiivskyi',
        name: { uk: 'Голосіївський', en: 'Holosiivskyi' },
      },
      { key: 'darnytskyi', name: { uk: 'Дарницький', en: 'Darnytskyi' } },
      { key: 'desnianskyi', name: { uk: 'Деснянський', en: 'Desnianskyi' } },
      { key: 'dniprovskyi', name: { uk: 'Дніпровський', en: 'Dniprovskyi' } },
      { key: 'obolonskyi', name: { uk: 'Оболонський', en: 'Obolonskyi' } },
      { key: 'pecherskyi', name: { uk: 'Печерський', en: 'Pecherskyi' } },
      { key: 'podilskyi', name: { uk: 'Подільський', en: 'Podilskyi' } },
      {
        key: 'sviatoshynskyi',
        name: { uk: 'Святошинський', en: 'Sviatoshynskyi' },
      },
      {
        key: 'solomianskyi',
        name: { uk: 'Солом’янський', en: 'Solomianskyi' },
      },
      {
        key: 'shevchenkivskyi',
        name: { uk: 'Шевченківський', en: 'Shevchenkivskyi' },
      },
    ],
  },
  {
    key: 'lviv',
    name: { uk: 'Львів', en: 'Lviv' },
    districts: [
      { key: 'halytskyi', name: { uk: 'Галицький', en: 'Halytskyi' } },
      { key: 'zaliznychnyi', name: { uk: 'Залізничний', en: 'Zaliznychnyi' } },
      { key: 'lychakivskyi', name: { uk: 'Личаківський', en: 'Lychakivskyi' } },
      { key: 'sykhivskyi', name: { uk: 'Сихівський', en: 'Sykhivskyi' } },
      { key: 'frankivskyi', name: { uk: 'Франківський', en: 'Frankivskyi' } },
      {
        key: 'shevchenkivskyi',
        name: { uk: 'Шевченківський', en: 'Shevchenkivskyi' },
      },
    ],
  },
  {
    key: 'odesa',
    name: { uk: 'Одеса', en: 'Odesa' },
    districts: [
      { key: 'kyivskyi', name: { uk: 'Київський', en: 'Kyivskyi' } },
      { key: 'malynovskyi', name: { uk: 'Малиновський', en: 'Malynovskyi' } },
      { key: 'peresypskyi', name: { uk: 'Пересипський', en: 'Peresypskyi' } },
      { key: 'prymorskyi', name: { uk: 'Приморський', en: 'Prymorskyi' } },
    ],
  },
];

export function findCity(key: string): City | undefined {
  return CITIES.find((city) => city.key === key);
}

export function districtsBelongTo(
  cityKey: string,
  districts: string[],
): boolean {
  const city = findCity(cityKey);

  if (!city) {
    return false;
  }

  const known = new Set(city.districts.map((district) => district.key));
  return districts.every((district) => known.has(district));
}
