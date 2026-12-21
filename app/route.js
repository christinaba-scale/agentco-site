import { htmlPage } from '../lib/html-page';

// /agentco: the benchmark page. Built once at deploy time and served as a static file.
export const dynamic = 'force-static';
export const GET = htmlPage('index.html');
