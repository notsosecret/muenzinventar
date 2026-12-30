// Baut aus index.html (Claude-Artefakt) die eigenständige Demo in demo/.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
let s = readFileSync('index.html', 'utf8');
const swap = (a, b) => {if (s.split(a).length !== 2) throw new Error('Stelle nicht eindeutig: ' + a); s = s.replace(a, () => b)};
swap("const url=id=>'/_blob/'+encodeURIComponent(id);", "const url=id=>window.__bild(id)||id;");
swap('<script>\n{', '<script src="demo.js?v=' + createHash('sha1').update(readFileSync('demo.js')).digest('hex').slice(0, 8) + '"></script>\n<script>\n{');
swap("images_unavailable:'In dieser Ansicht kann Claude keine Fotos lesen. Öffne die Seite auf claude.ai im Browser.'", "images_unavailable:''");
swap('Du kannst auch viele Fotos auf einmal wählen. Bestimmung und Wertsuche zählen zu deiner Claude-Nutzung.', 'Die Fotos bleiben in diesem Browser. Bestimmen und bewerten kann sie nur Claude, dafür sicherst du danach eine Datei.');
swap('<main class="wrap">', '<main class="wrap">\n<div class="demo note" id="imbox"><button type="button" class="x" id="imx" aria-label="Hinweis schließen">×</button><p id="imtext"><b>Demo mit Beispieldaten.</b> Münzen und Werte sind erfunden, Änderungen verschwinden beim Neuladen. Fotoerkennung und Wertsuche laufen nur in Claude. Du hast eine Exportdatei aus deinem Münzinventar? Importiere sie hier, sie bleibt nur in deinem Browser.</p><p id="imnote" role="status"></p><div class="row"><button type="button" class="main" id="impick">Exportdatei importieren</button><button type="button" id="imdel" hidden>Sammlung entfernen</button></div><input id="imfile" type="file" accept=".zip,application/zip" hidden></div>');
swap('</style>', '.demo{background:var(--pit);border-radius:10px;padding:14px 16px;margin:0 0 20px;display:grid;gap:12px}#imbox[hidden]{display:none}#imbox .x{top:4px;right:4px}#imtext{padding-right:36px}#imnote:empty{display:none}#imshow:not([hidden]){display:block;margin-top:14px}#flips,#take,#also button:first-child:last-child{display:none!important}\n</style>');
swap('<button id="zip" hidden>', '<button id="imtop">Importieren</button><button id="zip" hidden>');
mkdirSync('demo', {recursive: true});
writeFileSync('demo/index.html', s);
copyFileSync('demo.js', 'demo/demo.js');
