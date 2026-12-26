import {defineConfig} from 'vite'
import {fileURLToPath} from 'node:url'

const file=path=>fileURLToPath(new URL(path,import.meta.url))
export default defineConfig({
  build:{rolldownOptions:{input:{gap:file('./examples/cove.html'),foam:file('./examples/foam.html'),studies:file('./index.html'),cove:file('./examples/lab.html'),courses:file('./examples/courses.html'),still:file('./examples/still.html')}}}
})
