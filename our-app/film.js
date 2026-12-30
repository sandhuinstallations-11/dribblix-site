// All page data. `play` is a real recorded possession. `demo` is sample data and must keep its Demo label.

// Every number in `film` is a source frame (30 fps) of the 1080p match broadcast.
// The edit: each cut plays from..to at the speeds given ([source frame, speed]), eased between.
const cuts=[
  {from:830,to:1034,speed:[[830,1.7],[862,1.2],[884,.6],[898,.34],[904,.55],[912,.5],[918,.34],[924,.5],[932,.62],[941,.42],[950,.5],[957,.3],[961,.3],[970,.62],[985,.72],[996,.45],[1006,.28],[1013,.5],[1024,1.1],[1034,1.4]]},
  {from:1088,to:1108,speed:[[1088,.7],[1098,.45],[1108,.6]]},
  {from:1290,to:1434,speed:[[1290,.45],[1317,.5],[1345,1.15],[1395,1.15],[1434,.4]]}
];
const FINE=8; // slow motion is rendered at 8 in-between steps per source frame
const between=(keys,n)=>{let i=keys.findIndex(k=>k[0]>=n);if(i<1)return keys.at(i?-1:0).slice(1);const a=keys[i-1],b=keys[i],u=(n-a[0])/(b[0]-a[0]),t=u*u*(3-2*u);return a.slice(1).map((v,j)=>v+(b[j+1]-v)*t)};
// The source moment shown by every frame of the finished film. The film is cut from this list and the page reads it back, so they cannot drift.
const edit=c=>{const out=[];for(let n=c.from;n<c.to;n+=between(c.speed,n)[0])out.push(Math.round(n*FINE)/FINE);return out.concat(c.to)};
const film=Object.freeze({
  fps:30,cuts,frames:cuts.flatMap(edit),
  holds:[898,918,957],            // time freezes here until the visitor taps
  catch:941,buzzer:1001,net:1006, // catch to buzzer is 60 frames: the real two seconds
  // clean: the broadcast badge starts right of this, so the camera never goes there.
  // x: left edge of the crop. show: how much of it fills the screen.
  wide:{file:'play-wide.mp4',x:0,clean:1768,crop:[1920,944],show:[1920,944]},
  tall:{file:'play-tall.mp4',x:620,crop:[1080,944],show:[640,752]},
  // The virtual camera: [frame, x, y, push-in]
  focus:[[830,985,440,1],[898,985,400,1.07],[918,1000,400,1.05],[926,1010,400,1.03],[941,1180,390,1.14],[957,1330,380,1.2],[980,1180,380,1.12],[1006,1080,360,1.1],[1034,1050,420,1.2],[1088,1000,420,1.04],[1108,950,420,1.1],[1290,1180,440,1.03],[1317,1010,430,1.08],[1434,1060,400,1.17]],
  lift:[[941,0],[961,1],[1006,1],[1034,0]], // room above the picture for the top of the shot
  // Tag position above each player's head: [frame, x, y]
  tags:{
    88:[[790,760,235],[898,763,222],[918,775,222],[926,786,232],[948,716,212]],
    1:[[898,1210,372],[908,1200,325],[918,1199,285],[927,1236,252],[936,1290,234],[941,1300,226],[948,1323,219],[952,1300,216],[957,1266,176],[964,1205,150]]
  },
  // The real ball, read off the footage frame by frame. The light trails follow it.
  pass:[[924,844,247],[926,899,247],[928,966,240],[930,1013,247],[932,1069,251],[934,1138,265],[936,1199,275],[938,1245,291],[941,1272,303]],
  rim:[[957,1585,229],[960,1560,229],[963,1534,229],[966,1507,228],[969,1479,227],[972,1456,227],[975,1428,226],[978,1407,227],[981,1386,227],[984,1356,227],[987,1337,227],[990,1312,227],[993,1286,227],[996,1267,227],[999,1248,227],[1002,1227,228],[1007,1219,229],[1012,1198,226],[1017,1193,226],[1022,1182,226],[1027,1163,226],[1034,1140,226]],
  shot:n=>[-335+(n-960)*7.28,-66.6+.534*(n-982.3)**2] // from the rim, sideways; and height in the frame
});

const play=Object.freeze({
  home:{name:'Indian Railways',short:'RAIL',score:70,five:[[88,'Tushal Singh'],[1,'Sehaj Sekhon'],[12,'Princepal Singh'],[24,'Arvinder Singh'],[99,'Lokendra Singh']]},
  away:{name:'Punjab',short:'PUN',score:72,five:[[1,'Navkarman Singh'],[4,'Mandeep Singh'],[7,'Nawaz Panaich'],[8,'Gurbaz Sandhu'],[22,'Amjyot Gill']]},
  passer:88,shooter:1,points:3,seconds:2
});

