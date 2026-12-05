// Text for the interactive parts of the Get-help page (location and map).
// English is the source; each language overlays it from locales/*.ts. Any missing key falls back to English.
export type Features = {
  useLocation: string
  locating: string
  stopLocation: string
  locOn: string
  locDenied: string
  locUnavailable: string
  locTimeout: string
  locNone: string
  mapLabel: string
  mapNote: string
  mapChoose: string
  openGoogle: string
  you: string
  zoomIn: string
  zoomOut: string
  all: string
  medical: string
  police: string
  listNear: string
  listRegion: string
  noPlaces: string
  away: (d: string) => string
  pick: string
  directions: string
  viewOnMap: string
  directionsNote: string
  noDirections: string
  noPhone: string
  copyName: string
  copied: string
  copyFailed: string
  copyNumber: string
  listed: string
  listedNumber: string
  showOnMap: string
  noPosition: string
  noAddress: string
  mapLoads: string
  quickCalls: string
}

export const enFeatures: Features = {
  useLocation: 'Use my location',
  locating: 'Finding your location…',
  stopLocation: 'Stop using my location',
  locOn: 'Using your location. Places are sorted by distance.',
  locDenied: 'Location was not shared, so nothing was used. You can still choose your region.',
  locUnavailable: 'Your device could not find your location. Choose your region instead.',
  locTimeout: 'Finding your location took too long. Try again, or choose your region.',
  locNone: 'This browser cannot share a location. Choose your region instead.',
  mapLabel: 'Map of nearby places',
  mapNote: 'Map pictures come from OpenStreetMap, which can see roughly which area you look at and the address of this website. KELELA sends nothing. Drag the map to move it.',
  mapChoose: 'Choose your region or use your location to see places.',
  openGoogle: 'Open route in Google Maps',
  you: 'You',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  all: 'All places',
  medical: 'Medical',
  police: 'Police',
  listNear: 'Places, nearest first',
  listRegion: 'Places in your region',
  noPlaces: 'No verified place is listed here. Go to the nearest hospital or police unit, or ask someone to take you.',
  away: (d) => `${d} away`,
  pick: 'Select a place in the list to see details.',
  directions: 'Get directions',
  viewOnMap: 'Open in OpenStreetMap',
  directionsNote: 'Opens another website in a new tab, which will see the place you ask for. Leaving this page quickly does not close that tab.',
  noDirections: 'Directions are not offered for this entry.',
  noPhone: 'No phone number is listed for this place.',
  copyName: 'Copy place name',
  copied: 'Copied.',
  copyFailed: 'Could not copy. Select the text and copy it yourself.',
  copyNumber: 'Copy number',
  listed: 'Listed on OpenStreetMap. Not checked by KELELA: call ahead if you can.',
  listedNumber: 'From public listings. Not yet checked by KELELA.',
  showOnMap: 'Show on map',
  noPosition: 'No map position is known.',
  noAddress: 'No street address is listed. Use the map or directions.',
  mapLoads: 'This map loads when the page opens.',
  quickCalls: 'Call now',
}
