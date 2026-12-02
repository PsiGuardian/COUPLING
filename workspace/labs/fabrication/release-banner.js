import {WORKSPACE_RELEASES} from '../../Coupling/src/release.js';
document.querySelector('[data-release-banner]').textContent=Object.entries(WORKSPACE_RELEASES).map(([k,v])=>k+' '+v).join(' · ');
