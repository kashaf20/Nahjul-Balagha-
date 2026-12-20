import {defineConfig} from 'vite';
export default defineConfig({server:{watch:{ignored:['**/tmp/**','**/test-results/**','**/.wrangler/**']},proxy:{'/api':{target:'http://127.0.0.1:8787',changeOrigin:false}}}});
