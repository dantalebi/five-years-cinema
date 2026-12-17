// Rebuild the classification from the checked-in catalogue with no TMDB requests.
import fs from 'node:fs';
import {enrich} from './facets.mjs';
const file = new URL('./dist/catalog.json',import.meta.url);
const out = JSON.parse(fs.readFileSync(file));
const cache = JSON.parse(fs.readFileSync(new URL('./tmdb-cache.json',import.meta.url)));
console.log(enrich(out,cache));
fs.writeFileSync(file,JSON.stringify(out));
