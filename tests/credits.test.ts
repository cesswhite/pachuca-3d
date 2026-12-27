import { describe, expect, it } from 'vitest';
import { parseCityInfo } from '../src/data';
import info from '../public/data/info.json';
import pkg from '../package.json';

// @ts-expect-error módulo nativo Node sin @types/node en tsconfig
const fs = (await import('node:fs')) as { readFileSync: (p: string | URL, encoding: 'utf8') => string };
const leer = (rel: string): string => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

const COP_MODIFICADO =
  'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved';
const COP_RESPONSABILIDAD =
  'The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30';
const COP_PDF =
  'https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf';
const ODBL = 'https://opendatacommons.org/licenses/odbl/1-0/';
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

describe('avisos de licencia', () => {
  it('Copernicus: avisos literales y enlace a su licencia en el panel y los documentos', () => {
    expect(parseCityInfo(info).ok).toBe(true);
    for (const texto of [JSON.stringify(info), leer('../README.md'), leer('../DATA.md'), leer('../LICENSE')]) {
      expect(texto).toContain(COP_MODIFICADO);
      expect(texto).toContain(COP_RESPONSABILIDAD);
      expect(texto).toContain(COP_PDF);
    }
  });

  it('edificios: ODbL y crédito a cada subfuente de Overture', () => {
    expect(info.license).toBe(ODBL);
    for (const nombre of ['© OpenStreetMap contributors', '© Overture Maps Foundation', 'Microsoft ML Buildings', 'Google Open Buildings', 'sin aval de INEGI']) {
      expect(info.attribution).toContain(nombre);
    }
    expect(info.counts.buildings).toBe(82747 + 31611 + 14788);
  });

  it('modelos y código: CC BY 4.0, ODbL y textos de bibliotecas enlazados en Fuentes', () => {
    expect(pkg.license).toBe('MIT');
    expect(leer('../LICENSE').startsWith('MIT License\n\nCopyright (c) 2026 groobybugs')).toBe(true);
    const html = leer('../index.html');
    for (const enlace of [ODBL, CC_BY, 'LICENCIAS.txt']) expect(html).toContain(`href="${enlace}"`);
  });
});
