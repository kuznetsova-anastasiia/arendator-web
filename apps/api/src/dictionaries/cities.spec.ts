import { CITIES, districtsBelongTo, findCity } from './cities.js';

describe('cities dictionary', () => {
  it('contains Kyiv, Lviv and Odesa', () => {
    expect(CITIES.map((city) => city.key)).toEqual(['kyiv', 'lviv', 'odesa']);
  });

  it('has unique district keys inside every city', () => {
    for (const city of CITIES) {
      const keys = city.districts.map((district) => district.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('has names in both languages', () => {
    for (const city of CITIES) {
      expect(city.name.uk && city.name.en).toBeTruthy();
      for (const district of city.districts) {
        expect(district.name.uk && district.name.en).toBeTruthy();
      }
    }
  });

  it('checks that districts belong to the city', () => {
    expect(findCity('kyiv')?.name.en).toBe('Kyiv');
    expect(districtsBelongTo('kyiv', ['pecherskyi', 'podilskyi'])).toBe(true);
    expect(districtsBelongTo('kyiv', [])).toBe(true);
    expect(districtsBelongTo('kyiv', ['sykhivskyi'])).toBe(false);
    expect(districtsBelongTo('kharkiv', [])).toBe(false);
  });
});
