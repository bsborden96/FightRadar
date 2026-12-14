import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
export default defineConfig({
 root:resolve(process.cwd(),'github-pages'),base:'/FightRadar/',
 publicDir:resolve(process.cwd(),'public'),
 resolve:{alias:{'@':process.cwd()}},
 plugins:[react()],
 build:{outDir:resolve(process.cwd(),'pages-dist'),emptyOutDir:true,target:'safari16'}
});
