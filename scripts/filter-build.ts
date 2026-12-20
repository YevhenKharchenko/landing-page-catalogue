import { browseData } from './browse-data.ts'
import { replaceChanged, save } from './files.ts'

const path = 'dist/data/catalogue.json'
const { catalogue, compact, excluded } = await browseData(path)
if (excluded) await save(path, catalogue)
await replaceChanged('dist/data/browse.json', compact)
