// Indexed absolute deadlines. No clock, callbacks, or autonomous execution.
const finite=x=>Number.isFinite(x)&&x>=0;
const check=(condition,message)=>{if(!condition)throw RangeError('EVENT CALENDAR: '+message);};
const before=(a,b)=>a.at<b.at||a.at===b.at&&a.id<b.id;
export class EventCalendar{
 #heap=[];#positions=new Map();
 #swap(i,j){const h=this.#heap;const row=h[i];h[i]=h[j];h[j]=row;this.#positions.set(h[i].id,i);this.#positions.set(h[j].id,j);}
 #up(i){while(i>0){const p=(i-1)>>1;if(!before(this.#heap[i],this.#heap[p]))break;this.#swap(i,p);i=p;}return i;}
 #down(i){const h=this.#heap;while(i<h.length){let j=i,l=2*i+1,r=l+1;if(l<h.length&&before(h[l],h[j]))j=l;if(r<h.length&&before(h[r],h[j]))j=r;if(j===i)break;this.#swap(i,j);i=j;}}
 get size(){return this.#heap.length;}
 nextDeadline(){return this.#heap[0]?.at??Infinity;}
 deadline(id){const i=this.#positions.get(id);return i===undefined?undefined:this.#heap[i].at;}
 schedule(id,at){check(typeof id==='string'&&id.length>0&&id.length<=256&&finite(at),'invalid deadline');let i=this.#positions.get(id);if(i===undefined){check(this.size<100000,'calendar capacity');i=this.size;this.#heap.push({id,at});this.#positions.set(id,i);}else{if(this.#heap[i].at===at)return;this.#heap[i].at=at;}this.#down(this.#up(i));}
 cancel(id){const i=this.#positions.get(id);if(i===undefined)return false;const last=this.#heap.pop();this.#positions.delete(id);if(i<this.size){this.#heap[i]=last;this.#positions.set(last.id,i);this.#down(this.#up(i));}return true;}
 takeDue(now,limit=100000){check(finite(now)&&Number.isSafeInteger(limit)&&limit>=0,'invalid dispatch');const out=[];while(out.length<limit&&this.size&&this.#heap[0].at<=now){const row=this.#heap[0];this.cancel(row.id);out.push(row);}return out;}
 snapshot(){return {version:1,events:this.#heap.map(r=>({...r})).sort((a,b)=>before(a,b)?-1:before(b,a)?1:0)};}
 static restore(snapshot){check(snapshot?.version===1&&Array.isArray(snapshot.events)&&snapshot.events.length<=100000,'invalid snapshot');const c=new EventCalendar();for(const r of snapshot.events){check(r&&c.deadline(r.id)===undefined,'duplicate deadline');c.schedule(r.id,r.at);}return c;}
}
