import {tutorialStories,type TutorialStory} from './tutorialContent';
import {tutorialVisuals} from './tutorialVisuals';
import {tutorialPairs,type TutorialHostId} from './tutorialHosts';
import {extraStoriesA,extraVisualsA} from './tutorialExtraDataA';
import {extraStoriesB,extraVisualsB} from './tutorialExtraDataB';
import {extraStoriesC,extraVisualsC} from './tutorialExtraDataC';
import {extraStoriesD,extraVisualsD} from './tutorialExtraDataD';
import type {VisualMap} from './tutorialVisualModel';

export const extraTutorialStories:Readonly<Record<string,TutorialStory>>={...extraStoriesA,...extraStoriesB,...extraStoriesC,...extraStoriesD};
export const extraTutorialVisuals:VisualMap={...extraVisualsA,...extraVisualsB,...extraVisualsC,...extraVisualsD};
// Explicit distinct cast pairings by game. Keep the original 39 recommended pairs untouched.
const extraPairs:Readonly<Record<string,readonly [TutorialHostId,TutorialHostId]>>={
 yaniv:['gyaru','delinquent'],mitch:['geek','thoughtful'],royalcassino:['senior-man','senior-woman'],pokerbull:['office','delinquent'],trumpcrew:['boy','sporty'],pitypat:['gyaru','girl'],snipsnupsnorem:['boy','delinquent'],kingsinthe:['geek','senior-woman'],
 briscola:['senior-man','girl'],sueca:['office','sporty'],polignac:['geek','delinquent'],laus:['office','thoughtful'],kalter:['senior-man','delinquent'],gurka:['gyaru','sporty'],miseria:['office','senior-woman'],ciapano:['senior-man','thoughtful'],
 memory:['boy','girl'],beggar:['senior-man','sporty'],pishti:['gyaru','senior-woman'],rummy:['office','girl'],whist:['senior-man','thoughtful'],spades:['geek','sporty'],ohhell:['office','delinquent'],oldmaid:['boy','senior-woman'],fantan:['geek','girl'],crazyeight:['gyaru','sporty'],gofish:['boy','thoughtful'],authors:['office','senior-woman'],doubt:['gyaru','delinquent'],war:['boy','sporty'],'99add':['geek','thoughtful'],scopa:['senior-man','senior-woman'],blackjack:['office','girl'],
 durak2:['gyaru','delinquent'],perevodnoy:['geek','sporty'],schwimmen:['office','thoughtful'],euchre2:['boy','girl'],'euchre-uk':['senior-man','senior-woman'],germanwhist:['office','delinquent'],minnesotawhist:['geek','thoughtful'],chinesewhist:['boy','sporty'],knockout:['gyaru','sporty'],napoleon:['senior-man','delinquent'],cassino:['office','senior-woman'],allfour:['senior-man','girl'],sedma:['geek','delinquent'],sedmice:['geek','sporty'],rollingstone:['gyaru','girl'],rantergo:['boy','senior-woman'],truc:['senior-man','thoughtful'],
 '66':['senior-man','girl'],ecarte:['office','senior-woman'],hokm:['boy','sporty'],callbridge:['geek','thoughtful'],sergent:['senior-man','delinquent'],blacklady:['gyaru','girl'],blackmaria:['senior-man','senior-woman'],cangkul:['boy','sporty'],getaway:['gyaru','delinquent'],shithead2:['gyaru','sporty'],empatsatu:['geek','girl'],guessit:['office','thoughtful'],suitmatch:['geek','delinquent'],petrangola:['senior-man','senior-woman'],reddog:['office','girl'],
};
// The old data objects retain priority even if a later extension accidentally
// repeats a recommended ID. Tests reject any such duplicate before release.
export const allTutorialStories:Readonly<Record<string,TutorialStory>>={...extraTutorialStories,...tutorialStories};
export const allTutorialVisuals:VisualMap={...extraTutorialVisuals,...tutorialVisuals};
export const allTutorialPairs:Readonly<Record<string,readonly [TutorialHostId,TutorialHostId]>>={...extraPairs,...tutorialPairs};
export function hasCardClubGuide(id:string){
 return Object.prototype.hasOwnProperty.call(allTutorialStories,id)
   &&Object.prototype.hasOwnProperty.call(allTutorialVisuals,id)
   &&Object.prototype.hasOwnProperty.call(allTutorialPairs,id);
}
