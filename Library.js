/* Roadkill 0.3.1-beta — independent band mechanics for AI Dungeon.
   Original implementation; no campaign, external mods, or copyrighted card data.
   Namespace: state.roadkill; card ownership: RK/ prefix + roadkill type. */
var RK = (function () {
  var V = '0.3.1-beta';
  var tiers = [
    {name:'Local bar / DIY show', min:0, live:0, cap:'20–200'},
    {name:'Club support', min:15, live:25, cap:'100–600'},
    {name:'Regional tour support', min:30, live:50, cap:'300–1500'},
    {name:'Club headline / festival side stage', min:45, live:60, cap:'500–2500'},
    {name:'Theatre headline', min:60, live:70, cap:'1000–5000'},
    {name:'Arena support / major festival', min:70, live:75, cap:'5000–20000'},
    {name:'Arena headline / festival headline', min:85, live:80, cap:'10000+'}
  ];
  var stages=['booked','load-in','setup','line-check','soundcheck','doors','support','changeover','performance','load-out'];
  var glossary={
    'load-in':'Move gear from transport into venue; coordinate access, parking and safe handling.',
    'soundcheck':'Check channel inputs, gain, monitors and the front-of-house mix; musicians play representative material.',
    'line check':'Verify signal and routing for each input; not necessarily a full soundcheck.',
    'stage plot':'Diagram of performer positions, microphones, monitors, amps and power.',
    'input list':'List of audio channels, sources, microphone/DI needs and routing.',
    'backline':'Onstage instrument amplification and related shared or supplied equipment.',
    'monitor':'Onstage wedge or in-ear mix for performers; distinct from front-of-house sound.',
    'technical rider':'Technical requirements for a show; separate from hospitality requirements.',
    'changeover':'Transition between acts, including moving gear and checking lines.',
    'settlement':'Reconcile agreed fee, ticket proceeds or deductions after a show.',
    'load-out':'Pack and remove equipment after the show.',
    'headliner':'Act with top billing, generally longer set; support slots and festivals vary.',
    'opening act':'Earlier billed act with allotted set time and limited setup; follow venue instructions.',
    'setlist':'Ordered songs for a specific show, with estimated durations and transitions.',
    'encore':'Additional performance after the main set, if time and venue curfew permit.',
    'guitar':'String instrument; electric uses pickups and amplification, acoustic may use microphones or pickups/DI.',
    'bass':'Lower register rhythm/harmony; commonly uses bass amp or DI to mixing desk.',
    'drums':'Acoustic or electronic percussion; mic/DI needs vary, kits may be supplied by venue.',
    'keys':'Keyboard or synthesizer; commonly line outputs via DI and monitoring.',
    'vocals':'Microphone, monitor and suitable vocal range; avoid treating all vocal styles alike.',
    'merch':'Merchandise sales are distinct from gig guarantees and depend on attendance and agreement.',
    'mastering':'Final preparation of mixed recordings for distribution; distinct from mixing.'
  };
  var genres={
    metal:'Often guitar/bass/drums or programmed elements, varied clean and harsh vocals, subgenres differ greatly.',
    rock:'Flexible electric/acoustic instrumentation and live ensemble arrangements.',
    punk:'Often short energetic sets and DIY scenes; varied instrumentation and styles.',
    indie:'Diverse arrangements and aesthetics, frequently smaller venues and independent releases.',
    jazz:'Improvisation and ensemble interaction often central; charts and flexible sets may matter.',
    pop:'Hooks and production can drive arrangements; live bands, tracks and choreography are optional.',
    electronic:'Synths, controllers, playback or live electronic instruments; reliable routing and backups matter.',
    folk:'Acoustic or electric traditions and storytelling vary across regions.',
    hiphop:'MCs, DJs, producers, beats, live instruments and playback can all be used.',
    country:'Songwriting and storytelling, acoustic/electric instruments and varied performance circuits.',
    classical:'Repertoire, scores and ensemble arrangements; formal concert spaces often relevant.'
  };
  function str(v,n){return typeof v==='string'?v.trim().slice(0,n||160):'';}
  function num(v){if(v===null||v===undefined||String(v).trim()==='')return null;var n=Number(v);return isFinite(n)?n:null;}
  function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
  function score(v, fallback){var n=num(v);return n===null?fallback:Math.round(clamp(n,0,100));}
  function date(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;var d=new Date(s+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
  function id(prefix,s){s.counters[prefix]=(s.counters[prefix]||0)+1;return prefix+s.counters[prefix];}
  function initCounters(s){if(s.counters)return; s.counters={};[s.people,s.gigs,s.songs,s.messages,s.vacancies,s.otherBands,s.venues,s.tours].forEach(function(list){list.forEach(function(x){var m=String(x.id).match(/^([A-Z]+)(\d+)$/);if(m)s.counters[m[1]]=Math.max(s.counters[m[1]]||0,+m[2]);});});if(s.seq)s.counters.M=Math.max(s.counters.M||0,s.seq); }
  function get(){var s=state.roadkill||(state.roadkill={version:V,seq:0,band:null,people:[],gigs:[],songs:[],releases:[],messages:[],history:[],auto:true,active:null,era:'unspecified',tour:'',lastError:''});s.version=V;s.otherBands=s.otherBands||[];s.vacancies=s.vacancies||[];s.venues=s.venues||[];s.tours=s.tours||[];initCounters(s);if(!s.venuesMigrated){s.gigs.forEach(function(g){if(g.venue&&g.city&&g.tier)rememberVenue(s,g.venue,g.city,g.tier);});s.venuesMigrated=true;}s.snapshots=s.snapshots||{};s.editErrors=s.editErrors||{};s.people.forEach(function(p){p.status=p.status||'permanent';p.specialty=p.specialty||'';p.bonds=p.bonds||{chemistry:50,creative:50,trust:50,reliability:50};});return s;}
  function note(s){state.message='Roadkill: '+s;}
  function fail(m){throw new Error(m);}
  function lower(x){return String(x===undefined||x===null?'':x).trim().toLowerCase();}
  function find(list,id){return list.find(function(x){return lower(x.id)===lower(id);});}
  function named(list,value,key){var v=lower(value);if(!v)return null;var direct=find(list,value);if(direct)return direct;var matches=list.filter(function(x){return lower(x[key])===v;});if(matches.length>1)fail('Ambiguous name; use the exact ID.');return matches[0]||null;}
  function songRef(s,v){var x=named(s.songs,v,'title');if(!x)fail('Unknown song: '+v);return x;}
  function songIds(s,v){return str(v,2000).split(',').map(function(x){return x.trim();}).filter(Boolean).map(function(x){var song=songRef(s,x);if(song.archived)fail('Song '+song.id+' is archived; restore it before adding to a new setlist or release.');return song.id;});}
  function strictScore(v){var n=num(v);if(n===null||n<0||n>100)fail('Score must be 0–100.');return Math.round(n);}
  function oneLine(v){return String(v||'').replace(/[\r\n]+/g,' ').trim();}
  function activeMembers(s){return s.people.filter(function(p){return ['permanent','trial','session','touring'].includes(p.status);});}
  function peopleRef(s,v){var p=named(s.people,v,'name');if(!p)fail('Unknown musician: '+v);return p;}
  function need(s){if(!s.band)fail('Start with /band start Band name | genre | era | starting fame.');}
  function tiersFor(s){return tiers.filter(function(t){return s.band.fame>=t.min&&s.band.live>=t.live;});}
  function category(title){if(/^(Song |Songbook$|Discography$|Practice)/.test(title))return 'Roadkill:Songs';if(/^Gig /.test(title))return 'Roadkill:Gigs';if(/^(Calendar$|Tour )/.test(title))return 'Roadkill:Tours';if(/^Other Bands$/.test(title))return 'Roadkill:Other Bands';if(/^Venue/.test(title))return 'Roadkill:Venues';if(/^(Band$|Member |Roster$|Vacancies$)/.test(title))return 'Roadkill:Your Band';if(/^Publicity/.test(title))return 'Roadkill:Publicity';return 'Roadkill:Management';}
  function owned(c){return c.title&&c.title.indexOf('RK/ ')===0&&(c.type==='Roadkill'||c.type===category(c.title.slice(4))||(/^RK\/ Song S\d+$/.test(c.title)&&c.type==='Roadkill:Archived Songs'));}
  var cardIndex=null, cardState=null;
  function card(title,entry,keys,notes,overrideType){
    if(typeof storyCards==='undefined'||typeof addStoryCard!=='function')return;
    var t='RK/ '+title, typ=overrideType||category(title),s=cardState||get();if(s.editErrors[t])return;
    if(!cardIndex){cardIndex=Object.create(null);storyCards.forEach(function(c,j){if(owned(c)&&cardIndex[c.title]===undefined)cardIndex[c.title]=j;});}
    var i=cardIndex[t]===undefined?-1:cardIndex[t];
    var prior=i>=0?String(storyCards[i].description||''):'';var delimiter='\n--- YOUR NOTES ---\n';if(prior.includes(delimiter))notes=(notes||'')+delimiter+prior.slice(prior.indexOf(delimiter)+delimiter.length);else notes=(notes||'')+delimiter+prior;
    if(i<0){cardIndex[t]=storyCards.length;addStoryCard(keys||'roadkill::'+title,entry,typ,t,notes||'');}
    else if(storyCards[i].type!==typ||storyCards[i].entry!==entry||storyCards[i].keys!==(keys||'roadkill::'+title)||storyCards[i].description!==(notes||''))updateStoryCard(i,keys||'roadkill::'+title,entry,typ,t,notes||'');
    if((/^RK\/ (Song|Member|Gig) [SPG]\d+$/.test(t)||t==='RK/ Band'))s.snapshots[t]=entry;
  }
  function log(s,msg){s.history.push(msg);if(s.history.length>60)s.history.shift();}
  function message(s,kind,from,body){var m={id:id('M',s),kind:kind,from:str(from,100),body:str(body,500)};s.messages.push(m);if(s.messages.length>50)s.messages.shift();return m;}
  function calendar(s){return s.gigs.filter(function(g){return !['completed','cancelled','declined'].includes(g.status);}).sort(function(a,b){return (a.date||'9999').localeCompare(b.date||'9999');});}
  function sync(s){
    if(!s.band)return;
    cardState=s;cardIndex=null;var b=s.band, upcoming=calendar(s);
    card('Band',b.name+' | '+b.genre+' | Era: '+s.era+'\nFame '+b.fame+'/100 | Live reputation '+b.live+'/100 | Audience loyalty '+b.approval+'/100 | Industry standing '+b.industry+'/100 | Group morale '+b.morale+'/100\nTour: '+(s.tour||'None')+'\nEligible: '+tiersFor(s).map(function(t){return t.name;}).join('; '),b.name+', band fame, booking offer','/band status • /band tiers • /band morale 70 • /band tour offer Name | date | venue IDs • /band tour create Name');
    card('Roster',s.people.map(function(p){return p.id+' '+p.name+' — '+p.role+' | '+p.status+' | Personal fame '+p.fame+' | Skill '+p.skill;}).join('\n')||'No musicians registered. Use /band member.', 'band lineup, musicians, bandmates','/band member Name | role | skill | fame | specialty • /band vacancy role | requirements • /band audition V ID | name | skill | specialty | chemistry | reliability • /band closevacancy V ID');
    card('Calendar',upcoming.map(function(g){return g.id+' | '+(g.date||'Date TBC')+' | '+g.venue+' — '+g.city+' | '+g.billing+' | '+g.status+' | '+g.phase;}).join('\n')||'No upcoming gigs.', 'tour calendar, gig schedule, upcoming gigs','/band pitch City | date | venue ID or fictional • /band today YYYY-MM-DD • /band offer Venue | city | date | billing | tier | minutes | fee • /band accept G ID');
    card('Songbook',(s.songs.filter(function(x){return !x.archived;}).map(function(x){return x.id+' | '+x.title+' | '+x.status+' | '+x.minutes+' min | rehearsal '+x.practice+'/100';}).join('\n')||'No active songs.')+'\nArchived: '+s.songs.filter(function(x){return x.archived;}).length, 'songbook, setlist, song repertoire','/band song Title | minutes | credits | ready (optional) • /band ready Title • /band lyrics Title | lyrics • /band export all • /band import skip • /band archive song ID • /band restore song ID • /band delete song ID | confirm');
    card('Inbox',s.messages.slice(-8).map(function(m){return m.id+' ['+m.kind+'] '+m.from+': '+m.body;}).join('\n')||'No messages.', 'band inbox, booking email, tour manager text','/band msg text | sender | body • /band publicity interview | score | summary');
    card('History',s.history.slice(-15).join('\n')||'No completed activities.', 'band history, previous gigs','/band status • /band review G ID | music | presence | crowd | technical | professional | recap');
    if(s.auto)card('Automation','AI instructions (not player commands). Optional Roadkill structured events. Only after actually narrated new events, emit one marker on its own line after prose. [[RK_OFFER|venue|city|YYYY-MM-DD or TBC|billing|tier 1-7|set minutes|fee|stretch or blank]] for concrete offers. [[RK_PHASE|Gid|load-in/setup/line-check/soundcheck/doors/support/changeover/performance/load-out]] for actual progression. [[RK_REVIEW|Gid|music 0-100|presence|crowd|technical|professional|factual recap|optional recognized member]] only when an actual booked show ends. No markers for plans, hypotheticals or flashbacks. Never auto-accept. Use active gig ID from calendar.',b.name+', booking offer, soundcheck, final song, gig finished','For the AI, not you. Roadkill can detect offers, phases and completed shows when the model produces the markers. You do not need to enter them. Disable with /band auto off.');
    else if(typeof storyCards!=='undefined'&&storyCards.some(function(c){return c.title==='RK/ Automation'&&owned(c);}))card('Automation','Automatic event detection disabled.','roadkill::automation-disabled','Enable with /band auto on.');
    if(s.releases.length)card('Discography',s.releases.map(function(r){return r.title+' ('+r.kind+') | '+r.date+' | '+r.songs.join(', ');}).join('\n'),'discography, album, record release','/band release Title | single/EP/album/live | date | song IDs or titles');
    s.gigs.forEach(function(g){
      var review=g.review?'\nREVIEW: '+g.review.summary+'\nScores: '+g.review.scores.join('/')+' | Overall '+g.review.overall+'\n'+g.review.changes.join('; ')+'\nNew tiers: '+(g.review.unlocked.join(', ')||'None'):'';
      card('Gig '+g.id, g.venue+' — '+g.city+' | '+(g.date||'Date TBC')+' | '+g.billing+'\nStatus '+g.status+' | Phase '+g.phase+' | Set '+g.duration+' min | Fee '+g.fee+'\nSetlist: '+(g.setlist.map(function(x){var song=find(s.songs,x);return song?song.title:x;}).join(' > ')||'TBC')+'\nTerms: '+(g.terms||'TBC')+(g.tourId?'\nTour: '+g.tourId:'')+(g.runSheet?'\nEstimated run sheet (venue instructions override):\n'+g.runSheet.join('\n'):'')+(g.reviewPending?'\nPerformance appears finished; manual review pending.':'')+review, 'roadkill '+g.id+(['completed','declined','cancelled'].includes(g.status)?'':', '+g.venue), '/band terms '+g.id+' | fee | inclusions • /band accept '+g.id+' • /band schedule '+g.id+' | 20:00 • /band phase '+g.id+' | performance • /band setlist '+g.id+' | song IDs or titles • /band review '+g.id+' | 80 | 80 | 80 | 80 | 80 | recap. '+(g.review?'Review scores: music/presence/crowd/technical/professional.':''));
    });
    s.songs.forEach(function(x){card('Song '+x.id,songEntry(x),x.archived?'roadkill archived '+x.id:x.title,(x.archived?'Archived; retained for continuity. /band restore '+x.id:'Editable fields above. /band lyrics '+x.id+' | lyrics • /band ready '+x.id+' • /band rehearse '+x.id+' | 10 • /band archive '+x.id)+' • /band export '+x.id+' • /band delete '+x.id+' | confirm',x.archived?'Roadkill:Archived Songs':null);});
    s.people.forEach(function(p){card('Member '+p.id,memberEntry(p),p.name,'/band member '+p.name+' | role | skill | fame | specialty • /band bond '+p.id+' | chemistry | 70 • /band hire '+p.id+' | trial • /band depart '+p.id+' | mutual | reason • /band familiarity '+p.id+' | 100 • /band reject '+p.id+' | reason');});
    if(s.vacancies.length)card('Vacancies',s.vacancies.map(function(v){return v.id+' '+v.role+' | '+v.status+' | '+v.requirements;}).join('\n'),'band auditions, musician vacancy','/band vacancy role | requirements • /band audition V ID | name | skill | specialty | chemistry | reliability • /band closevacancy V ID');
    if(s.messages.some(function(m){return m.kind==='publicity';}))card('Publicity',s.messages.filter(function(m){return m.kind==='publicity';}).slice(-15).map(function(m){return m.from+': '+m.body;}).join('\n'),'band publicity, press, media appearances','/band publicity interview | reception | recap | optional member');
    if(s.venues.length)card('Venues',s.venues.map(function(v){return v.id+' '+v.name+' — '+v.city+' | Tier '+v.tier+' | '+v.details;}).join('\n'),'registered venues, booking venues','/band venue Name | city | tier | details • /band pitch City | date | venue ID');
    s.tours.forEach(function(t){card('Tour '+t.id,t.title+' | '+t.status+'\n'+t.stops.map(function(g,i){return (i+1)+'. '+g.date+' '+g.venue+' — '+g.city+' | '+g.billing+' | '+g.duration+' min | '+g.fee+' | '+g.terms;}).join('\n')+'\nLinked gigs: '+(t.gigs.join(', ')||'None until accepted'),t.title,'/band tour accept '+t.id+' • /band tour decline '+t.id+' • /band tour terms '+t.id+' | stop number | fee | inclusions • /band tour link '+t.id+' | G ID');});
    if(s.otherBands.length)card('Other Bands',s.otherBands.map(function(b){return b.id+' '+b.name+' | '+b.genre+' | Fame '+b.fame+' | Live '+b.live+' | '+b.connection+' | '+b.lineup+'\n'+b.history.slice(-3).join('\n');}).join('\n'),'other bands, support bands, rival bands','/band otherband name | genre | fame | live | connection | lineup • /band bandlink B ID | shared event');
  }
  function songEntry(x){return 'Title: '+oneLine(x.title)+'\nStage: '+x.status+'\nMinutes: '+x.minutes+'\nRehearsal: '+x.practice+'\nCredits: '+oneLine(x.credits)+'\n---LYRICS---\n'+x.lyrics;}
  function memberEntry(p){return 'Name: '+oneLine(p.name)+'\nRole: '+oneLine(p.role)+'\nSkill: '+p.skill+'\nPersonal fame: '+p.fame+'\nSpecialty: '+oneLine(p.specialty)+'\nStatus (managed): '+p.status+'\nChemistry: '+p.bonds.chemistry+'\nCreative: '+p.bonds.creative+'\nTrust: '+p.bonds.trust+'\nReliability: '+p.bonds.reliability+'\nFamiliarity: '+(p.familiarity===undefined?100:p.familiarity);}
  function reconcile(s){
    if(!s.band||typeof storyCards==='undefined')return false;
    var changed=false,errors=[];
    storyCards.forEach(function(c){if(!owned(c)||!(/^RK\/ (Song|Member|Gig) [SPG]\d+$/.test(c.title)||c.title==='RK/ Band'))return;var previous=s.snapshots[c.title];if(previous===undefined)return;if(c.entry===previous){if(s.editErrors[c.title]){delete s.editErrors[c.title];changed=true;}return;}
      try{
        if(c.title.indexOf('RK/ Song ')==0){var x=find(s.songs,c.title.slice(9)),m=String(c.entry).match(/^Title: ([^\n]+)\nStage: ([^\n]+)\nMinutes: ([^\n]+)\nRehearsal: ([^\n]+)\nCredits: ([^\n]*)\n---LYRICS---\n([\s\S]*)$/);if(!x||!m)fail('Keep the song field labels and lyric separator.');var title=str(m[1]),stage=lower(m[2]),mins=num(m[3]),practice=strictScore(m[4]);if(!title||!['idea','writing','demo','rehearsal','recording','mixing','mastering','released'].includes(stage)||mins===null||mins<=0||mins>60||m[6].length>4000||s.songs.some(function(z){return z!==x&&lower(z.title)===lower(title);}))fail('Invalid or duplicate song fields.');if(mins!==x.minutes&&s.gigs.some(function(g){return g.setlist.includes(x.id)&&['booked','offered'].includes(g.status)&&g.setlist.reduce(function(n,j){return n+(j===x.id?mins:find(s.songs,j).minutes);},0)>g.duration;}))fail('Duration would overfill a booked set.');Object.assign(x,{title:title,status:stage,minutes:mins,practice:practice,credits:m[5],lyrics:m[6]});}
        else if(c.title==='RK/ Band'){var m=String(c.entry).match(/^([^|\n]+) \| ([^|\n]+) \| Era: ([^\n]+)\nFame (\d+)\/100 \| Live reputation (\d+)\/100 \| Audience loyalty (\d+)\/100 \| Industry standing (\d+)\/100 \| Group morale (\d+)\/100\nTour: ([^\n]*)\nEligible: [^\n]*$/);if(!m)fail('Preserve band fields. Eligible tiers are calculated.');var b={name:str(m[1]),genre:str(m[2]),fame:strictScore(m[4]),live:strictScore(m[5]),approval:strictScore(m[6]),industry:strictScore(m[7]),morale:strictScore(m[8])};if(!b.name||!b.genre)fail('Band name and genre required.');Object.assign(s.band,b);s.era=str(m[3]);s.tour=m[9]==='None'?'':str(m[9]);}
        else if(c.title.indexOf('RK/ Gig ')==0){var g=find(s.gigs,c.title.slice(8)),old=String(previous).split('\n'),lines=String(c.entry).split('\n'),m=lines[0].match(/^(.+) — (.+) \| (.+) \| (.+)$/),n=lines[1]&&lines[1].match(/^Status (.+) \| Phase (.+) \| Set (\d+) min \| Fee (.*)$/);if(!g||!m||!n||!['offered','booked'].includes(g.status)||n[1]!==g.status||n[2]!==g.phase||lines.slice(2).join('\n')!==old.slice(2).join('\n'))fail('Only open gig venue, city, date, billing, set duration and fee are editable; use commands for status, setlist and reviews.');var day=m[3]==='Date TBC'?'':m[3],mins=num(n[3]);if((day&&!date(day))||mins<5||mins>300||g.setlist.reduce(function(v,j){return v+find(s.songs,j).minutes;},0)>mins)fail('Invalid date or set duration.');if(s.gigs.some(function(z){return z!==g&&lower(z.venue)===lower(m[1])&&lower(z.city)===lower(m[2])&&z.date===day&&!['declined','cancelled'].includes(z.status);}))fail('Duplicate gig.');Object.assign(g,{venue:str(m[1]),city:str(m[2]),date:day,billing:str(m[4]),duration:mins,fee:str(n[4])});if(g.setTime)schedule(s,[g.id,g.setTime]);}
        else{var p=find(s.people,c.title.slice(11)),m=String(c.entry).match(/^Name: ([^\n]+)\nRole: ([^\n]+)\nSkill: ([^\n]+)\nPersonal fame: ([^\n]+)\nSpecialty: ([^\n]*)\nStatus \(managed\): ([^\n]+)\nChemistry: ([^\n]+)\nCreative: ([^\n]+)\nTrust: ([^\n]+)\nReliability: ([^\n]+)\nFamiliarity: ([^\n]+)$/);if(!p||!m||m[6]!==p.status||s.people.some(function(z){return z!==p&&lower(z.name)===lower(m[1]);}))fail('Invalid member fields; use hire/depart for status.');var skill=strictScore(m[3]),fame=strictScore(m[4]),bonds={chemistry:strictScore(m[7]),creative:strictScore(m[8]),trust:strictScore(m[9]),reliability:strictScore(m[10])},fam=strictScore(m[11]);Object.assign(p,{name:str(m[1]),role:str(m[2]),skill:skill,fame:fame,specialty:m[5],bonds:bonds,familiarity:fam});}
        delete s.editErrors[c.title];s.snapshots[c.title]=c.entry;changed=true;
      }catch(e){s.editErrors[c.title]=e.message;errors.push(c.title+': '+e.message);}
    });
    if(errors.length)note('Manual edit retained, not applied: '+errors.join('; '));return changed;
  }
  function start(s,a){
    if(s.band)fail('Band already established. Use /band status.');
    if(!str(a[0]))fail('Provide a band name.');
    s.band={name:str(a[0]),genre:str(a[1])||'unspecified',fame:score(a[3],0),live:score(a[4],20),approval:25,industry:20,morale:70};
    s.era=str(a[2])||'unspecified';log(s,'Band established: '+s.band.name+'.');
    return 'Started '+s.band.name+'.';
  }
  function offer(s,a,auto){
    need(s);
    var venue=str(a[0]),city=str(a[1]),when=str(a[2]),billing=str(a[3])||'support',tier=num(a[4]);
    if(!venue||!city)fail('Offer needs venue and city.');
    if(when&&lower(when)!=='tbc'&&!date(when))fail('Use YYYY-MM-DD or TBC.');
    if(tier===null||tier%1!==0||tier<1||tier>tiers.length)fail('Tier must be 1–7.');
    var mins=num(a[5]);if(mins===null||mins<5||mins>300||mins%1!==0)fail('Set length must be 5–300 minutes.');
    var t=tiers[tier-1], eligible=s.band.fame>=t.min&&s.band.live>=t.live;
    if(!eligible&&str(a[7]).toLowerCase()!=='stretch')fail('Band is below this tier. Add stretch as last field only for a justified exceptional offer.');
    when=lower(when)==='tbc'?'':when;
    var dup=s.gigs.find(function(g){return g.venue.toLowerCase()===venue.toLowerCase()&&g.city.toLowerCase()===city.toLowerCase()&&g.date===when&&!['declined','cancelled'].includes(g.status);});
    if(dup)return 'Already recorded '+dup.id+'.';
    var g={id:id('G',s),venue:venue,city:city,date:when,billing:billing,tier:tier,duration:mins,fee:str(a[6])||'Negotiable',status:'offered',phase:'offer',setlist:[],review:null};
    g.terms=str(a[8],500)||'Inclusions and settlement TBC';s.gigs.push(g);message(s,'email','Booking contact',offerText(g)+(eligible?'':' Exceptional offer; verify details.'));
    rememberVenue(s,venue,city,tier);
    log(s,'Offer '+g.id+': '+venue+'.');return 'Tentative offer: '+offerText(g)+' Accept with /band accept '+g.id+' or negotiate with /band terms '+g.id+'.';
  }
  function offerText(g){return g.id+' — '+g.venue+', '+g.city+' | '+(g.date||'Date TBC')+' | '+g.billing+' | '+g.duration+' min | Fee: '+g.fee+' | Included/terms: '+(g.terms||'TBC');}
  function rememberVenue(s,name,city,tier){var v=s.venues.find(function(x){return lower(x.name)===lower(name)&&lower(x.city)===lower(city);});if(!v){v={id:id('N',s),name:name,city:city,tier:tier,details:''};s.venues.push(v);}return v;}
  function venue(s,a){if(!str(a[0])||!str(a[1]))fail('Use venue Name | city/region | tier 1–7 | details.');var n=num(a[2]);if(n===null||n%1||n<1||n>7)fail('Venue tier 1–7 required.');var v=rememberVenue(s,a[0],a[1],n);v.tier=n;v.details=str(a[3],500)||v.details;return 'Registered '+v.id+' '+v.name+' — '+v.city+'.';}
  function proposed(s,v,day,billing){var t=v.tier;return {venue:v.name,city:v.city,date:day,billing:billing|| (t===1?'local bill':t===2||t===3||t===6?'support':'headline'),tier:t,duration:[25,30,35,50,75,40,90][t-1],fee:[100,250,500,800,1500,2500,5000][t-1]+' '+(s.currency||'scenario currency')+' (negotiable guarantee)',terms:'Proposed: venue PA and engineer, basic hospitality; travel, accommodation and backline TBC; settlement after show.'};}
  function pitch(s,a){need(s);var city=str(a[0]),day=str(a[1]);if(!city)fail('Use pitch City | YYYY-MM-DD | optional venue name/ID or fictional.');if(!date(day)){if(lower(day)==='tbc'||!day){if(s.today)day=offsetDate(s.today,14);else fail('Supply a proposed show date, or /band today YYYY-MM-DD to suggest a date two weeks ahead. No real-world clock used.');}else fail('Use YYYY-MM-DD.');}
    var top=tiersFor(s).length, opts=s.venues.filter(function(v){return lower(v.city)===lower(city)&&v.tier<=top;}),name=str(a[2]),v;
    if(lower(name)==='fictional'){var names=['The Basement Bar','The Copper Club','The Circuit Room','The Foundry Hall','The Lantern Theatre','The Meridian Arena','The Summit Stadium'];v={name:names[top-1]+' (fictional)',city:city,tier:top};}
    else if(name){v=opts.find(function(x){return lower(x.id)===lower(name)||lower(x.name)===lower(name);});if(!v)fail('Register the named venue in this city at an eligible tier with /band venue first.');}
    else {v=opts[0];if(!v)fail('No eligible registered venue in '+city+'. Register one with /band venue, or explicitly choose fictional as the third field.');}
    var g=proposed(s,v,day);return offer(s,[g.venue,g.city,g.date,g.billing,String(g.tier),String(g.duration),g.fee,'',g.terms],false);
  }
  function offsetDate(day,n){var d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
  function terms(s,a){var g=find(s.gigs,a[0]);if(!g||g.status!=='offered')fail('Only tentative offers can be negotiated.');if(!str(a[1])||!str(a[2]))fail('Use terms G ID | proposed fee | proposed inclusions/conditions.');g.fee=str(a[1]);g.terms=str(a[2],500);return 'Revised proposal: '+offerText(g);}
  function tourCommand(s,a){var m=String(a[0]||'').match(/^(offer|accept|decline|link|terms|create)(?:\s+(.+))?$/i);if(!m){s.tour=str(a[0]);return 'Tour label updated; use /band tour offer for linked itinerary.';}var action=lower(m[1]),arg=str(m[2]);
    if(action==='create'){if(!arg)fail('Use tour create Name.');if(s.tours.some(function(t){return lower(t.title)===lower(arg)&&t.status!=='declined';}))fail('Tour already exists.');var t={id:id('T',s),title:arg,status:'booked',stops:[],gigs:[]};s.tours.push(t);s.tour=arg;return 'Created '+t.id+'; link existing booked gigs with /band tour link '+t.id+' | G ID.';}
    if(action==='offer'){var title=arg||'Tour proposal',day=str(a[1]),ids=str(a[2],1000).split(',').map(function(x){return x.trim();}).filter(Boolean),billing=str(a[3]);if(!date(day))fail('Use tour offer Name | first date YYYY-MM-DD | venue IDs separated by commas | optional billing.');var venues=ids.length?ids.map(function(x){var v=find(s.venues,x);if(!v)fail('Unknown venue ID: '+x);return v;}):s.venues.filter(function(v){return v.tier<=tiersFor(s).length;}).slice(0,6);if(!venues.length||venues.length>20)fail('Register 1–20 suitable venues first.');var top=tiersFor(s).length;if(venues.some(function(v){return v.tier>top;}))fail('Venue exceeds eligible tier.');var stops=venues.map(function(v,i){return proposed(s,v,offsetDate(day,i*2),billing);});if(s.tours.some(function(t){return lower(t.title)===lower(title)&&t.status!=='declined';}))fail('Existing tour with that name; use tour terms or accept.');var t={id:id('T',s),title:title,status:'offered',stops:stops,gigs:[]};s.tours.push(t);message(s,'email','Tour booking contact',t.id+' '+title+': '+stops.length+' dates from '+day+'. Proposed guarantees and inclusions in tour card; accept, decline or negotiate.');return 'Tentative '+t.id+' '+title+': '+stops.map(function(g){return g.date+' '+g.venue+' — '+g.fee;}).join('; ')+'. Full terms on tour card. /band tour accept '+t.id;}
    var t=find(s.tours,arg);if(!t)fail('Use actual tour ID.');
    if(action==='terms'){if(t.status!=='offered')fail('Only tentative tours can be revised.');var i=num(a[1]);if(i===null||i%1||i<1||i>t.stops.length||!str(a[2])||!str(a[3]))fail('Use tour terms T ID | stop number | fee | inclusions.');t.stops[i-1].fee=str(a[2]);t.stops[i-1].terms=str(a[3],500);return 'Revised proposed stop '+i+'.';}
    if(action==='decline'){if(t.status!=='offered')fail('Only tentative tours can be declined.');t.status='declined';return t.id+' declined.';}
    if(action==='link'){var g=find(s.gigs,a[1]);if(!g||t.status!=='booked'||g.status!=='booked')fail('Booked tour and gig required.');if(g.tourId&&g.tourId!==t.id)fail('Gig already linked to another tour.');if(!t.gigs.includes(g.id))t.gigs.push(g.id);g.tourId=t.id;return 'Linked '+g.id+' to '+t.id;}
    if(t.status==='booked')return t.id+' already accepted.';if(t.status!=='offered')fail('Only tentative tours can be accepted.');var days=t.stops.map(function(g){return g.date;});if(s.gigs.some(function(g){return days.includes(g.date)&&['offered','booked'].includes(g.status);}))fail('A date conflicts with an open gig; resolve before accepting.');if(t.stops.some(function(g){return g.tier>tiersFor(s).length;}))fail('Current fame/live below proposed tier.');t.stops.forEach(function(g){var x=Object.assign({},g,{id:id('G',s),tourId:t.id,status:'booked',phase:'booked',setlist:[],review:null});s.gigs.push(x);t.gigs.push(x.id);});t.status='booked';s.tour=t.title;log(s,t.id+' accepted — '+t.gigs.length+' booked dates.');return t.id+' accepted: '+t.gigs.join(', ')+'.';
  }
  function transition(s,a,mode){
    var g=find(s.gigs,a[0]);if(!g)fail('Unknown gig ID.');
    if(mode==='accept'){if(g.status!=='offered')fail('Only offers can be accepted.');g.status='booked';g.phase='booked';s.active=g.id;}
    else if(mode==='decline'){if(g.status!=='offered')fail('Only offers can be declined.');g.status='declined';g.phase='closed';}
    else if(mode==='cancel'){if(g.status!=='booked')fail('Only bookings can be cancelled.');g.status='cancelled';g.phase='closed';if(s.active===g.id)s.active=null;}
    else if(mode==='phase'){
      if(g.status!=='booked')fail('Gig must be booked.');
      var ph=lower(a[1]).replace(/ /g,'-'), next=stages.indexOf(ph), old=stages.indexOf(g.phase);
      if(next<0||next<old)fail('Invalid or backward phase.');g.phase=ph;s.active=g.id;
    } else if(mode==='date'){
      if(!['offered','booked'].includes(g.status)||!date(a[1]))fail('Use valid date for an open gig.');g.date=a[1];
    }
    if(mode!=='phase')log(s,g.id+' '+mode+': '+g.venue+'.');return g.id+' '+g.status+' / '+g.phase+'.';
  }
  function complete(s,a){
    need(s);var g=find(s.gigs,a[0]);if(!g)fail('Unknown gig ID.');
    if(g.status==='completed')return g.id+' already reviewed; no score changes.';
    if(g.status!=='booked'||stages.indexOf(g.phase)<stages.indexOf('performance'))fail('Gig must be booked and in performance or load-out.');
    var ratings=a.slice(1,6).map(function(x){var n=num(x);if(n===null||n<0||n>100)fail('Provide five ratings 0–100.');return Math.round(n);});
    if(ratings.length!==5)fail('Provide five ratings.');
    var summary=str(a[6],450);if(!summary)fail('Provide a factual recap.');
    var b=s.band, old=tiersFor(s).map(function(t){return t.name;});
    var overall=Math.round(ratings[0]*.30+ratings[1]*.20+ratings[2]*.25+ratings[3]*.10+ratings[4]*.15);
    var bandControlled=Math.round((ratings[0]*.35+ratings[1]*.25+ratings[2]*.25+ratings[4]*.15));
    var changes=[];
    function change(obj,k,d,label){var before=obj[k];obj[k]=score(before+d,before);changes.push(label+' '+before+'→'+obj[k]);}
    change(b,'fame',clamp(Math.round((overall-50)/18),-2,3),'Band fame');
    change(b,'live',clamp(Math.round((bandControlled-50)/10),-4,5),'Live rep');
    change(b,'approval',clamp(Math.round((ratings[2]-50)/12),-4,4),'Audience');
    change(b,'industry',clamp(Math.round((ratings[4]-50)/15),-3,3),'Industry');
    // Personal recognition only when an individual contribution is explicitly identified.
    if(str(a[7])){var p=s.people.find(function(x){return x.name.toLowerCase()===str(a[7]).toLowerCase()||lower(x.id)===lower(a[7]);});
      if(p&&activeMembers(s).includes(p))change(p,'fame',clamp(Math.round((ratings[1]-50)/20),-2,2),p.name+' fame');}
    g.review={scores:ratings,overall:overall,summary:summary,changes:changes,unlocked:tiersFor(s).map(function(t){return t.name;}).filter(function(x){return !old.includes(x);})};
    g.reviewPending=false;g.status='completed';g.phase='closed';if(s.active===g.id)s.active=null;
    log(s,g.id+' completed at '+g.venue+' | '+overall+'/100 | '+summary);
    return 'Reviewed '+g.id+': '+overall+'/100. '+changes.join('; ')+'.';
  }
  function member(s,a){need(s);if(!str(a[0]))fail('Member name is required.');var p=s.people.find(function(x){return x.name.toLowerCase()===str(a[0]).toLowerCase();});if(!p){p={id:id('P',s),name:str(a[0]),role:'',fame:0,skill:40,status:'permanent',specialty:'',bonds:{chemistry:50,creative:50,trust:50,reliability:50}};s.people.push(p);}p.role=str(a[1])||p.role||'musician';p.skill=score(a[2],p.skill);p.fame=score(a[3],p.fame);if(str(a[4]))p.specialty=str(a[4],300);return 'Registered '+p.name+'.';}
  function song(s,a){need(s);if(!str(a[0]))fail('Song title required.');var n=num(a[1]);if(n===null||n<=0||n>60)fail('Duration must be >0 and ≤60 minutes.');if(str(a[3])&&!['ready','released'].includes(lower(a[3])))fail('Optional fourth field must be ready or released.');if(s.songs.some(function(x){return x.title.toLowerCase()===str(a[0]).toLowerCase();}))fail('Song already exists.');var x={id:id('S',s),title:str(a[0]),minutes:n,status:'idea',practice:lower(a[3])==='ready'||lower(a[3])==='released'?100:0,credits:str(a[2]),lyrics:''};if(x.practice===100)x.status='released';s.songs.push(x);return 'Created '+x.id+' '+x.title+'.';}
  function songCleanup(s,a,mode){var x=songRef(s,a[0]);if(mode==='archive'){x.archived=true;return x.id+' '+x.title+' archived; existing setlists and credits preserved. Restore with /band restore '+x.id+'.';}if(mode==='restore'){x.archived=false;return x.id+' restored to active songbook.';}
    var used=s.gigs.some(function(g){return g.setlist.includes(x.id);})||s.releases.some(function(r){return r.songs.includes(x.id);});if(used)fail('This song is referenced in a gig or release. Archive it instead; history must stay intact.');
    if(lower(a[1])!=='confirm')return 'Permanently delete '+x.id+' '+x.title+'? This removes lyrics and credit data from this adventure. If sure, /band delete '+x.id+' | confirm. Portable exports are separate.';
    var title='RK/ Song '+x.id;if(typeof storyCards!=='undefined'){var indices=[];storyCards.forEach(function(c,i){if(c.title===title&&owned(c))indices.push(i);});if(indices.length&&typeof removeStoryCard!=='function')fail('Card removal unavailable in this runtime; archive instead.');indices.reverse().forEach(function(i){removeStoryCard(i);});}
    s.songs=s.songs.filter(function(y){return y!==x;});delete s.snapshots[title];delete s.editErrors[title];cardIndex=null;log(s,'Unused song '+x.id+' removed.');return x.id+' deleted from active state and owned card. Portable copies remain separate.';
  }
  function songUpdate(s,a,mode){var x=songRef(s,a[0]);
    if(mode==='ready'){x.status='released';x.practice=100;return x.title+' marked previously released and fully rehearsed; no fame awarded.';}
    if(mode==='lyrics'){x.lyrics=String(a.slice(1).join('|')).slice(0,4000);return 'Lyrics saved.';}
    if(mode==='rehearse'){var n=num(a[1]);if(n===null||n<1||n>20)fail('Practice improvement 1–20.');x.practice=score(x.practice+n,x.practice);return 'Practice '+x.practice+'/100.';}
    var allowed=['idea','writing','demo','rehearsal','recording','mixing','mastering','released'];var status=lower(a[1]);if(!allowed.includes(status))fail('Unknown song stage.');x.status=status;return 'Song stage: '+status+'.';
  }
  function setlist(s,a){var g=find(s.gigs,a[0]);if(!g||!['offered','booked'].includes(g.status))fail('Open gig required.');var ids=songIds(s,a[1]);if(!ids.length)fail('Provide song IDs or titles separated by commas.');var mins=ids.reduce(function(n,x){return n+find(s.songs,x).minutes;},0);if(mins>g.duration)fail('Setlist '+mins+' min exceeds '+g.duration+' min, before transitions.');g.setlist=ids;return 'Setlist saved: '+mins+' / '+g.duration+' min (before transitions).';}
  function publicity(s,a){need(s);var kind=lower(a[0]),review=str(a[2],350),n=num(a[1]);if(!['interview','livestream','review','social','release'].includes(kind)||n===null||n<0||n>100||!review)fail('Use publicity type | reception 0–100 | summary | optional member.');var b=s.band,delta=clamp(Math.round((n-50)/20),-2,2);
    var memberName=str(a[3]),p=memberName?s.people.find(function(x){return lower(x.id)===lower(memberName)||x.name.toLowerCase()===memberName.toLowerCase();}):null;if(memberName&&!p)fail('Unknown member.');
    var target=p||b;var old=target.fame;target.fame=score(old+delta,old);log(s,kind+': '+review+' | Fame '+old+'→'+target.fame);message(s,'publicity',kind,review);return kind+' logged; fame '+old+'→'+target.fame+'.';}
  function release(s,a){need(s);var title=str(a[0]),kind=lower(a[1])==='ep'?'EP':lower(a[1]),day=str(a[2]),ids=songIds(s,a[3]);if(!title||!['single','EP','album','live'].includes(kind)||!date(day)||!ids.length||ids.some(function(x){return !find(s.songs,x);}))fail('Release: title | single/EP/album/live | YYYY-MM-DD | S IDs');if(s.releases.some(function(x){return x.title.toLowerCase()===title.toLowerCase();}))fail('Release already exists.');s.releases.push({title:title,kind:kind,date:day,songs:ids});ids.forEach(function(x){find(s.songs,x).status='released';});log(s,'Released '+kind+' '+title+' on '+day+'.');return 'Release recorded.';}
  function recruit(s,a,cmd){
    if(cmd==='vacancy'){var role=str(a[0]);if(!role)fail('Provide a role.');var v={id:id('V',s),role:role,requirements:str(a[1],300),status:'open'};s.vacancies.push(v);return 'Opened '+v.id+' '+role+'.';}
    if(cmd==='audition'){var v=find(s.vacancies,a[0]);if(!v||v.status!=='open')fail('Open vacancy required.');var name=str(a[1]);if(!name)fail('Candidate name required.');if(named(s.people,name,'name'))fail('Musician already exists; use /band bond or hire.');var p={id:id('P',s),name:name,role:v.role,specialty:str(a[3],300),skill:strictScore(a[2]),fame:0,status:'candidate',vacancy:v.id,bonds:{chemistry:strictScore(a[4]||50),creative:50,trust:50,reliability:strictScore(a[5]||50)}};s.people.push(p);return p.id+' auditioned for '+v.role+'.';}
    if(cmd==='closevacancy'){var v=find(s.vacancies,a[0]);if(!v||v.status!=='open')fail('Open vacancy required.');v.status='closed';s.people.filter(function(p){return p.vacancy===v.id&&p.status==='candidate';}).forEach(function(p){p.status='rejected';});return 'Closed '+v.id+'; remaining applicants marked rejected.';}
    var p=peopleRef(s,a[0]);
    if(cmd==='reject'){if(p.status!=='candidate')fail('Only audition candidates can be rejected.');p.status='rejected';p.departure=str(a[1],300)||'Not selected';log(s,p.name+' audition declined: '+p.departure);message(s,'text',s.band.name,'Thank you '+p.name+' for auditioning. We will not be proceeding with your application.');return p.name+' declined politely; candidate history retained.';}
    if(cmd==='bond'){var k=lower(a[1]);if(!Object.prototype.hasOwnProperty.call(p.bonds,k))fail('Bond: chemistry, creative, trust, reliability.');p.bonds[k]=strictScore(a[2]);return p.name+' '+k+' '+p.bonds[k]+'/100.';}
    if(cmd==='hire'){var mode=lower(a[1])||'permanent';if(!['permanent','trial','session','touring'].includes(mode))fail('Hire status: permanent/trial/session/touring.');if(!['candidate','rejected','former','trial','session','touring'].includes(p.status))fail('Already a permanent member.');p.status=mode;var v=find(s.vacancies,p.vacancy);if(v&&mode==='permanent')v.status='filled';p.familiarity=0;log(s,p.name+' joined as '+mode+'; repertoire familiarity starts at 0.');return p.name+' hired ('+mode+').';}
    if(cmd==='depart'){if(!activeMembers(s).includes(p))fail('Only active musicians can depart.');var mode=lower(a[1]);if(!['quit','fired','mutual'].includes(mode))fail('Departure type: quit/fired/mutual.');p.status='former';p.departure=mode+' — '+str(a[2],300);log(s,p.name+' departed: '+p.departure);return p.name+' departed; credits and history preserved.';}
    if(cmd==='familiarity'){p.familiarity=strictScore(a[1]);return p.name+' repertoire familiarity '+p.familiarity+'/100.';}
  }
  function otherBand(s,a){var name=str(a[0]);if(!name)fail('Provide another band name.');if(lower(name)===lower(s.band.name))fail('Your band is already registered.');var b=named(s.otherBands,name,'name');if(!b){b={id:id('B',s),name:name,genre:'unspecified',fame:0,live:20,connection:'unacquainted',lineup:'',history:[]};s.otherBands.push(b);}b.genre=str(a[1])||b.genre;b.fame=score(a[2],b.fame);b.live=score(a[3],b.live);b.connection=str(a[4])||b.connection;b.lineup=str(a[5],300)||b.lineup;return 'Registered '+b.id+' '+b.name+'.';}
  function bandLink(s,a){var b=named(s.otherBands,a[0],'name');if(!b||!str(a[1]))fail('Use other band ID/name | factual shared event.');b.history.push(str(a[1],400));if(b.history.length>20)b.history.shift();return 'Shared history recorded for '+b.name+'.';}
  function clockMinutes(t){var m=String(t||'').match(/^(\d{2}):(\d{2})$/);return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null;}
  function formatTime(n){var day=Math.floor(n/1440);n=((n%1440)+1440)%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(day?' ('+(day>0?'+':'')+day+'d)':'');}
  function schedule(s,a){var g=find(s.gigs,a[0]),t=clockMinutes(a[1]);if(!g||!['offered','booked'].includes(g.status)||t===null)fail('Use open gig ID | HH:MM (set start).');var head=/headlin/i.test(g.billing),festival=/festival/i.test(g.billing);g.setTime=a[1];g.runSheet=[['load-in',t-(festival?100:head?240:150)],['setup',t-(festival?65:head?195:115)],[festival?'line check':'soundcheck',t-(festival?25:head?150:90)],['standby / changeover',t-15],['performance',t],['set ends',t+g.duration],['load-out / settlement (estimate)',t+g.duration+(head?30:15)]].map(function(row){return formatTime(row[1])+' '+row[0];});return 'Estimated run sheet saved; venue instructions override it. No clock advanced.';}
  function portableData(x){return 'Roadkill portable song v1\nTitle: '+oneLine(x.title)+'\nMinutes: '+x.minutes+'\nCredits: '+oneLine(x.credits)+'\n---LYRICS---\n'+x.lyrics;}
  function parsePortable(entry){var m=String(entry||'').match(/^Roadkill portable song v1\nTitle: ([^\n]+)\nMinutes: ([^\n]+)\nCredits: ([^\n]*)\n---LYRICS---\n([\s\S]*)$/);if(!m)fail('Invalid song format.');var n=num(m[2]);if(n===null||n<=0||n>60||m[1].length>160||m[4].length>4000)fail('Invalid song fields.');return {title:m[1],minutes:n,credits:m[3],lyrics:m[4]};}
  function exportSongs(s,a){var list=lower(a[0])==='all'||!str(a[0])?s.songs:[songRef(s,a[0])];if(!list.length)fail('No songs to export.');list.forEach(function(x){var title='RK Portable/ '+x.title, i=storyCards.findIndex(function(c){return c.title===title&&c.type==='Roadkill Portable Song';});var entry=portableData(x),notes='Portable Roadkill song. Export this card using AI Dungeon; import it into a different adventure, then /band import. No career stats included.';if(i<0)addStoryCard('roadkill-portable-'+x.id,entry,'Roadkill Portable Song',title,notes);else updateStoryCard(i,'roadkill-portable-'+x.id,entry,'Roadkill Portable Song',title,notes);});return list.length+' portable song card(s) ready for native export.';}
  function importSongs(s,a){var mode=lower(a[0])||'skip';if(!['skip','replace','both'].includes(mode))fail('Use import skip/replace/both.');var n=0,skipped=0,bad=0;storyCards.filter(function(c){return c.type==='Roadkill Portable Song';}).forEach(function(c){try{var x=parsePortable(c.entry),existing=s.songs.find(function(y){return lower(x.title)===lower(y.title);});if(existing&&mode==='skip'){skipped++;return;}if(existing&&mode==='replace'){if(s.gigs.some(function(g){return g.setlist.includes(existing.id);})&&existing.minutes!==x.minutes)fail('Existing setlist uses song duration.');Object.assign(existing,x);}else{if(existing){var base=x.title,i=2;while(s.songs.some(function(y){return lower(y.title)===lower(base+' ('+i+')');}))i++;x.title=base+' ('+i+')';}x.id=id('S',s);x.status='idea';x.practice=0;s.songs.push(x);}n++;}catch(e){bad++;}});return 'Imported '+n+' songs; '+skipped+' skipped; '+bad+' invalid/conflicting. New songs start fresh.';}
  function execute(s,cmd,a){
    if(cmd==='start')return start(s,a);
    if(cmd==='help')return 'start, status, pitch, offer, accept, decline, cancel, date, phase, schedule, review, member, vacancy, audition, hire, depart, bond, familiarity, otherband, bandlink, song, archive, restore, delete, ready, lyrics, rehearse, songstage, setlist, release, export, import, publicity, tour, venue, today, currency, terms, reject, closevacancy, msg, auto, morale, tiers, glossary';
    need(s);
    if(cmd==='status')return s.band.name+' | Fame '+s.band.fame+' | Live '+s.band.live+' | '+calendar(s).length+' open events.';
    if(cmd==='offer')return offer(s,a,false);
    if(cmd==='pitch')return pitch(s,a);
    if(['accept','decline','cancel','date','phase'].includes(cmd))return transition(s,a,cmd);
    if(cmd==='review')return complete(s,a);
    if(cmd==='member')return member(s,a);
    if(['vacancy','audition','hire','depart','bond','familiarity','reject','closevacancy'].includes(cmd))return recruit(s,a,cmd);
    if(cmd==='otherband')return otherBand(s,a);
    if(cmd==='bandlink')return bandLink(s,a);
    if(cmd==='schedule')return schedule(s,a);
    if(cmd==='export')return exportSongs(s,a);
    if(cmd==='import')return importSongs(s,a);
    if(cmd==='song')return song(s,a);
    if(['archive','restore','delete'].includes(cmd))return songCleanup(s,a,cmd);
    if(['lyrics','rehearse','songstage','ready'].includes(cmd))return songUpdate(s,a,cmd);
    if(cmd==='setlist')return setlist(s,a);
    if(cmd==='release')return release(s,a);
    if(cmd==='publicity')return publicity(s,a);
    if(cmd==='tour')return tourCommand(s,a);
    if(cmd==='venue')return venue(s,a);
    if(cmd==='terms')return terms(s,a);
    if(cmd==='currency'){if(!str(a[0]))fail('Provide in-world currency label.');s.currency=str(a[0],30);return 'Booking currency label saved.';}
    if(cmd==='today'){if(!date(a[0]))fail('Use today YYYY-MM-DD (in-world date).');s.today=a[0];return 'Booking reference date saved; no clock advanced.';}
    if(cmd==='msg'){if(!str(a[1])||!str(a[2]))fail('Use msg email/text | from | body.');message(s,str(a[0])||'text',a[1],a.slice(2).join('|'));return 'Message logged.';}
    if(cmd==='auto'){if(!['on','off'].includes(lower(a[0])))fail('Use on or off.');if(s.auto===(lower(a[0])==='on'))return 'Automatic markers already '+(s.auto?'enabled':'disabled')+'.';s.auto=lower(a[0])==='on';return 'Automatic markers '+(s.auto?'enabled':'disabled')+'.';}
    if(cmd==='morale'){var n=num(a[0]);if(n===null||n<0||n>100)fail('Use 0–100.');s.band.morale=score(n,70);return 'Group morale updated (manual).';}
    if(cmd==='tiers')return tiers.map(function(t,i){return (i+1)+': '+t.name+' (fame '+t.min+', live '+t.live+')';}).join('\n');
    if(cmd==='glossary')return glossary[str(a[0]).toLowerCase()]||'No entry yet.';
    fail('Unknown command. /band help');
  }
  function input(text){
    var s=get();var m=String(text).trim().match(/^\/?(?:\/band|!band)\s+(\w+)(?:\s+([\s\S]*))?$/i); // slash command only; allow optional extra slash
    // A new input clears an unfinished maintenance receipt, so ordinary play is not swallowed.
    s.pendingReceipt=null;
    if(reconcile(s))sync(s);
    if(!m)return {text:text};
    try{var a=(m[2]||'').split('|').map(function(x){return x.trim();});if(lower(m[1])==='lyrics'){var raw=m[2]||'',split=raw.indexOf('|');if(split>=0)a=[raw.slice(0,split).trim(),raw.slice(split+1).replace(/^ /,'')];}var noSync=lower(m[1])==='auto'&&['on','off'].includes(lower(a[0]))&&s.auto===(lower(a[0])==='on');var result=execute(s,m[1].toLowerCase(),a);if(!noSync)sync(s);if(Object.keys(s.editErrors).length)result+=' | Manual edits need attention: '+Object.keys(s.editErrors).map(function(k){return k+': '+s.editErrors[k];}).join('; ');note(result);s.pendingReceipt=result;}
    catch(e){note(e.message);s.pendingReceipt='Command not completed: '+e.message;}
    // AID can treat stop:true or an empty input as a script failure even after state/card writes.
    return {text:'[Roadkill: band management command processed. No story progression.]'};
  }
  function context(text){
    var s=get();
    if(s.pendingReceipt){
      var receiptGuide='[ROADKILL MAINTENANCE TURN: A band command was handled by the script. Do not advance time or the narrative, invent events, or emit event markers. Reply with a brief out-of-character acknowledgement only.]\n';
      var receiptLimit=typeof info!=='undefined'&&num(info.maxChars)!==null?Number(info.maxChars):Infinity;
      return {text:String(text).length+receiptGuide.length<=receiptLimit?receiptGuide+text:text};
    }
    if(!s.band)return {text:text};
    if(reconcile(s))sync(s);
    var b=s.band;var active=find(s.gigs,s.active);
    var guide='[ROADKILL BAND CONTEXT: '+b.name+' ('+b.genre+'), era '+s.era+'. Fame '+b.fame+', live '+b.live+', morale '+b.morale+'. Current booking: '+(active?active.id+' '+active.venue+' '+active.phase:'none')+'. Never invent an accepted booking or completed gig. Respect chronology, roles, instruments and player agency. Eligible tiers: '+tiersFor(s).map(function(t){return t.name;}).join(', ')+'.';
    if(active&&active.reviewPending)guide+=' The active performance appears finished; review pending. If evidence supports a completed show, provide a factual review marker with ratings or leave pending for manual review. ';
    if(active&&active.setlist.length){guide+=' Setlist in order: '+active.setlist.map(function(i){var x=find(s.songs,i);return x?x.title+' ('+x.practice+'% rehearsed)':i;}).join(' > ')+'. Do not invent or rewrite saved lyrics. ';var lyricSong=active.setlist.map(function(i){return find(s.songs,i);}).filter(Boolean).find(function(x){return lower(String(text).slice(-1600)).includes(lower(x.title));});if(lyricSong&&lyricSong.lyrics)guide+=' Actual lyrics for '+lyricSong.title+': '+lyricSong.lyrics.slice(0,600)+' (excerpt; use only saved wording). ';}
    var newcomers=activeMembers(s).filter(function(p){return p.familiarity!==undefined&&p.familiarity<70;});if(newcomers.length)guide+=' New members need repertoire rehearsal: '+newcomers.map(function(p){return p.name+' '+p.familiarity+'%';}).join(', ')+'. Do not assume they know the set. ';
    if(active&&active.runSheet)guide+=' Estimated local run sheet: '+active.runSheet.join('; ')+'. Respect existing in-world clock; only describe phases when actually happening. ';
    var recent=String(text).slice(-1800).toLowerCase(), relevant=Object.keys(glossary).filter(function(k){return recent.includes(k);}).slice(0,4);
    relevant.forEach(function(k){guide+=' '+k+': '+glossary[k];});
    var gen=genres[b.genre.toLowerCase().replace(/[^a-z]/g,'')];if(gen)guide+=' Genre: '+gen;
    if(s.auto)guide+=' AFTER prose, only when an actual new event is explicitly narrated, optionally append a single line: [[RK_OFFER|venue|city|YYYY-MM-DD or TBC|billing|tier 1-7|set minutes|fee|stretch or blank]] for a concrete offer; [[RK_PHASE|Gid|load-in/setup/line-check/soundcheck/doors/support/changeover/performance/load-out]] only for actual scene advancement; [[RK_REVIEW|Gid|music 0-100|presence|crowd|technical|professional|factual recap|optional recognized member]] only when the whole actual show has ended. No markers for plans, speculation, flashbacks or quotes. No auto acceptance. Do not mention markers in prose.';
    guide+=']\n';
    // Preserve other scripts' context; only inject when enough space.
    var limit=typeof info!=='undefined'&&num(info.maxChars)!==null?Number(info.maxChars):Infinity;
    if(String(text).length+guide.length>limit)return {text:text};
    return {text:guide+text};
  }
  function output(text){
    var s=get();
    if(s.pendingReceipt){
      var receipt=s.pendingReceipt;s.pendingReceipt=null;
      return {text:'[Roadkill: '+receipt+']'};
    }
    if(!s.band||!s.auto)return {text:text};
    var original=String(text), lines=original.split(/\r?\n/), prose=lines.filter(function(l){return !/^\s*\[\[RK_(?:OFFER|PHASE|REVIEW)\|.*\]\]\s*$/.test(l);}).join('\n');
    var hasProse=!!prose.trim(), applied=false;
    lines.forEach(function(line){
      var m=line.match(/^\s*\[\[RK_(OFFER|PHASE|REVIEW)\|([^\r\n]*)\]\]\s*$/);if(!m||!hasProse)return;
      var a=m[2].split('|').map(function(x){return x.trim();});
      try{
        // Only recognized positive indications, anchored to actual narrative. Explicit commands remain fallback.
        if(m[1]==='OFFER'&&/\b(?:offer(?:ed|s)?|booking|slot|invite(?:d|s)?|guarantee)\b/i.test(prose)&&!(/\b(?:hypothetical|imagine if|might offer|could offer|if we got)\b/i.test(prose))){offer(s,a,true);applied=true;}
        if(m[1]==='PHASE'&&lower(a[0])===lower(s.active)&&stages.slice(1).includes(lower(a[1]).replace(/ /g,'-'))&&/\b(?:stage|set|performance|load.out|load.in|soundcheck|line.check|doors|support|changeover|setup)\b/i.test(prose)&&!(/\b(?:if|when|imagine|will|would|could|might|remember|earlier)\b/i.test(prose))){transition(s,a,'phase');applied=true;}
        if(m[1]==='REVIEW'&&lower(a[0])===lower(s.active)&&/\b(?:set (?:ends|ended|is over|finished)|show (?:ends|ended|is over|finished)|final song (?:ends|ended|finished)|last note|encore ends)\b/i.test(prose)&&!(/\b(?:when|if|after) (?:the |your )?(?:show|set) (?:ends|is over)\b/i.test(prose))){complete(s,a);applied=true;}
      }catch(e){s.lastError=e.message;}
    });
    var g=find(s.gigs,s.active);
    if(g&&g.status==='booked'&&['performance','load-out'].includes(g.phase)&&!g.reviewPending&&/\b(?:(?:your|the) set (?:ends|ended|is over|finished)|you finish(?:ed)? (?:the|your) set|the final song (?:ends|ended|finished)|the show (?:ends|ended|is over))\b/i.test(prose)&&!(/\b(?:if|when|imagine|will|would|could|might|remember|earlier)\b/i.test(prose))){g.reviewPending=true;note(g.id+' may have ended; use /band review to confirm ratings.');applied=true;}
    if(applied)sync(s);
    return {text:prose.trim()?prose:text};
  }
  return {input:input,context:context,output:output,version:V};
})();
