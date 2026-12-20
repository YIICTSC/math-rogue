import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const [source,out]=process.argv.slice(2);
const all=await readFile(source,'utf8');
const head=all.indexOf('EventState Events::update(');
assert(head>=0,'pinned source update definition');
const start=all.indexOf('{',head);
let end=start,level=0;
for(;end<all.length;end++){
 if(all[end]==='{')level++;
 if(all[end]==='}'&&!--level)break;
}
assert.ok(end>start);
const body=all.slice(start,end+1);
assert(body.includes('population >= pgm_read_word(&onPopulation[id])'));
assert(body.includes('.built > 0')&&body.includes('EventState::justTriggered'));
const cpp=`#include <cstdint>
#include <cstdio>
enum class EventState {untriggered,justTriggered,triggered};
struct Building {
 enum class IDs {zero,count};
 struct Status {int built;};
};
uint16_t onPopulation[1]{};uint8_t dependsOn[1]{};
uint16_t pgm_read_word(const uint16_t* x){return *x;}
uint8_t pgm_read_byte(const uint8_t* x){return *x;}
struct Events {
 static EventState update(EventState, uint8_t, uint16_t, Building::Status*);
};
EventState Events::update(EventState ev,uint8_t id,uint16_t population,Building::Status buildings[static_cast<uint8_t>(Building::IDs::count)]) ${body}
int main(){
 for(int state=0;state<3;++state)for(int pop=0;pop<=40;++pop)
  for(int minimum=0;minimum<=40;++minimum)for(int prior=0;prior<3;++prior){
    onPopulation[0]=uint16_t(minimum);
    Building::Status stats[1]{{prior}};
    const auto observed=Events::update(static_cast<EventState>(state),0,uint16_t(pop),stats);
    std::printf("%d %d %d %d %d\\n",state,pop,minimum,prior,int(observed));
  }
}
`;
await writeFile(out,cpp);
