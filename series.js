const seriesNotes = {
  'mice-operations': ['Event delivery', 'Follow an Abu Dhabi delegate programme from airport arrivals and hotel desks to coach departures and service recovery.'],
  'amsterdam-product-discovery': ['Product development', 'Follow an Amsterdam tour concept from customer research through pricing, supplier feasibility and the pilot decision.'],
  'tour-quotation': ['Commercial operations', 'Build a city-tour quotation step by step, from fixed costs and margins to a client-ready offer.'],
  'tourism-operations-excellence': ['Quality management', 'Build an operating system for tourism teams using procedures, process maps and corrective action.'],
  'hotel-apartment-excellence': ['Hospitality', 'Connect maintenance, housekeeping and front-office routines to the guest-ready apartment standard.'],
  'ai-hotel-apartments': ['Hospitality technology', 'Explore role-specific AI toolkits for apartment operations, from the front office to the operations manager.'],
  'ai-tourism-operations': ['Travel technology', 'Apply a tourism prompting framework to front-line service, destination operations and commercial work.'],
  'operations-systems': ['Dispatch and allocation', 'Examine two daily decisions for operations managers: assigning the right people and monitoring the fleet.']
};
const seriesHome='https://ahmedqualityops.com';
function numberedParts(series){return series.entries.filter(entry=>Number.isInteger(entry.n))}
function seriesCover(id){
 const series=readingSeries[id],info=seriesNotes[id],count=numberedParts(series).length;
 return `<a class="book" href="#series/${id}"><span class="subject">${info[0]}</span><h3>${escapeHTML(series.title)}</h3><p>${info[1]}</p><span class="bookbase"><span>${count} parts</span><b>View reading order</b></span></a>`;
}
const operationsAI = 'ai-tourism-operations';
const operationsTitle = 'Travel and Tourism Operations Excellence & AI';
function operationsArticles() {
 const paths = new Set([...readingSeries[qualitySeries].entries, ...readingSeries[operationsAI].entries]
  .map(entry => readingPaths[entry.path] || entry.path));
 return articleIndex.filter(article => (article.sourcePaths || [readingPaths[new URL(article.url, seriesHome).pathname] || new URL(article.url, seriesHome).pathname])
  .some(path => paths.has(path))).sort((a, b) => a.title.localeCompare(b.title, 'en'));
}
function operationsCollection() {
 const articles = operationsArticles();
 const links = articles.map(article =>
  `<li><a href="${escapeHTML(article.url)}"><strong>${escapeHTML(article.title)}</strong></a></li>`
 ).join('');
 main.innerHTML = `<section class="page contents"><a class="under" href="#series">All collections</a><div class="seriesheading"><div class="eyebrow">${articles.length} articles</div><h1>${operationsTitle}</h1></div><ul class="chapters article-titles">${links}</ul></section>`;
}
function collectionGrid(limit=7){return `<div class="collection-grid">${Object.keys(seriesNotes).filter(id=>id!==hotelAI && id!==operationsAI).slice(0,limit).map(id=>`<a class="collection-tile" href="#series/${id}"><img loading="lazy" src="covers/${id}.webp" alt=""><div><small>${seriesNotes[id][0]}</small><h3>${escapeHTML(id===qualitySeries?operationsTitle:id===hotelSeries?"Hotel & Serviced Apartment Operations":readingSeries[id].title)}</h3><span>${id===qualitySeries?operationsArticles().length+" articles":id===hotelSeries?"6 decision guides":numberedParts(readingSeries[id]).length+" parts"} · ${id===qualitySeries?'Browse articles':'View reading order'}</span></div></a>`).join('')}</div>`}
function shelf(){return `<section class="section shelf"><div class="sectionhead"><div><div class="eyebrow">Knowledge library</div><h2>Explore the collections</h2></div><a class="under" href="#series">All six collections</a></div>${collectionGrid()}</section>`}
function seriesIndex(){main.innerHTML=`<section class="page"><div class="eyebrow">Knowledge library</div><h1>Article series</h1><p class="intro">Choose a subject to see its full reading order, or find an individual guide in the <a class="under" href="#library">article index</a>.</p>${collectionGrid(8)}</section>`}
function seriesContents(id){
 if(id===qualitySeries || id===operationsAI)return operationsCollection();
 if(id===hotelSeries || id===hotelAI)return hotelCollection();
 const series=readingSeries[id],parts=numberedParts(series),overview=series.entries.find(e=>e.n===null);
 main.innerHTML=`<section class="page contents"><a class="under" href="#series">All article series</a><div class="seriesheading"><div class="eyebrow">${seriesNotes[id][0]} · ${parts.length} parts</div><h1>${escapeHTML(series.title)}</h1><p class="intro">${seriesNotes[id][1]}</p><div class="actions"><a class="primary" href="${seriesHome+parts[0].path}">Start here · Part 1</a>${overview?`<a class="under" href="${seriesHome+overview.path}">Read series introduction</a>`:''}</div></div><p>Finish with ${anchor(seriesHome+parts.at(-1).path,parts.at(-1).title)}.</p>${id===qualitySeries?guideLink(decisionGuides[6]):id===pricingSeries?guideLink(decisionGuides[7]):''}${fastStart(id)}${Object.entries(pathways).filter(([,p])=>p.id===id).map(([route,p])=>'<p>Worked example · '+anchor('#'+route,p.title)+'</p>').join('')}<h2>Reading order</h2><ol class="chapters">${parts.map(p=>`<li><a href="${seriesHome+p.path}"><small>Part ${p.n}</small><strong>${escapeHTML(p.title)}</strong></a>${relatedVideos(p.path)}</li>`).join('')}</ol></section>`;
}
