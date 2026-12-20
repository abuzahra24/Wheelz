'use strict';

/* Responsive photo sources for images updated by page scripts. */
const wheelzImages = (() => {
  const variants = {"car-black":[180,440,880],"car-crossover-blue":[360,440,720,880],"car-red":[180,360,440,720,880],"car-silver":[80,160,200,420,840,1320],"car-suv-white":[180,420,840],"car-van-grey":[360,440,720,880],"corniche-side":[380,880,1480,1760],"cta-sky":[460,920,1420,2840],"handover-station":[180,380,760,1680,3360],"hero-corniche":[380,620,760,1500,3000],"interior":[720,1440],"keys":[360,720,1320],"northcoast-sunset":[200,400,480,1040,2080],"tile-city":[180,360,680],"tile-driver":[180,360,680],"tile-family":[180,360,680],"tile-suv":[180,360,680],"trunk":[180,360,480,960],"vehicle-interior":[480,960]};
  const srcsetFor = value => {
    const match = /assets\/img\/([a-z0-9-]+)\.webp$/.exec(String(value));
    const widths = match && variants[match[1]];
    return widths ? widths.map(w => 'assets/img/' + match[1] + '-' + w + '.webp ' + w + 'w').join(', ') : '';
  };
  function setSource(image, source) {
    const srcset = srcsetFor(source);
    if (srcset && !image.hasAttribute('sizes')) image.sizes = '(max-width: 767px) 92vw, 60vw';
    if (srcset) image.srcset = srcset;
    else image.removeAttribute('srcset');
    image.src = source;
  }
  return { setSource };
})();
