// The app reads translations, legal text and emergency rules from the website, so they are edited in one place.
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
config.watchFolders = [path.resolve(__dirname, '../access/src'), path.resolve(__dirname, '../access/public')]

module.exports = config
