import { makeDeck, makeEntry, type Deck } from './types';
import { sampleDeckEntries } from './generators';
export function sampleDeck():Deck{ return makeDeck('Classroom sample · 课堂示例', sampleDeckEntries().map(e=>makeEntry(e))); }
