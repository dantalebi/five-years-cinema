// Stable references from one catalogue film. The browser build uses this
// same function for the picker, reader links and automatic rotation.
export function archiveKeys(C, f) {
  return [
    ...f.m.map(i => (C.groups[i].kind === 'period' ? 'era/' : 'movement/') + C.groups[i].id),
    ...f.th.map(i => 'theme/' + C.themes[i].id),
    ...f.d.map(i => 'director/' + C.dirs[i]),
    ...f.c.map(i => 'country/' + C.countries[i]),
    ...f.g.filter(i => C.gname[i]).map(i => 'genre/' + i),
    ...f.tags.map(i => C.tags[i].axis + '/' + C.tags[i].id)
  ];
}
