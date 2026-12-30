// Baut aus index.html (Claude-Artefakt) die eigenständige Demo in demo/.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
let s = readFileSync('index.html', 'utf8');
const swap = (a, b) => {if (s.split(a).length !== 2) throw new Error('Stelle nicht eindeutig: ' + a); s = s.replace(a, () => b)};
swap("const url=id=>'/_blob/'+encodeURIComponent(id);", "const url=id=>id;");
swap('<script>\n{', '<script src="demo.js"></script>\n<script>\n{');
swap("images_unavailable:'In dieser Ansicht kann Claude keine Fotos lesen. Öffne die Seite auf claude.ai im Browser.'", "images_unavailable:'In der Demo ist die Fotoerkennung ausgeschaltet. Du kannst Münzen ohne Foto eintragen.'");
swap('<main class="wrap">', '<main class="wrap">\n<p class="demo"><b>Demo mit Beispieldaten.</b> Münzen und Werte sind erfunden, Änderungen verschwinden beim Neuladen. Fotoerkennung und Wertsuche laufen nur in Claude.</p>');
swap('</style>', '.demo{background:var(--pit);border-radius:10px;padding:14px 16px;margin:0 0 20px}#snap,#shoot,#pick,#s0 .soft,#also button:first-child:last-child{display:none!important}\n</style>');
mkdirSync('demo', {recursive: true});
writeFileSync('demo/index.html', s);
copyFileSync('demo.js', 'demo/demo.js');
