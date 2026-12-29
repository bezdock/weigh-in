import brand from '../brand.json';
import { DEMO_APP } from './demo/flag';

/** The app's name, from brand.json, the one place to change it. */
export const APP = brand.name;
/** The name of the installed app: the demo build has its own. */
export const INSTALLED = DEMO_APP ? brand.demoName : brand.name;
