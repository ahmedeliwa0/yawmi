/* Things the page gets from outside its own code: the platform bridges, the
   libraries it loads with <script>, and the Capacitor plugins it talks to. */
declare var Capacitor: any;
declare var firebase: any;
declare var Chart: any;
declare var L: any;
declare var pdfjsLib: any;
declare var YawmiApp: any;
declare var YawmiMap: any;
interface Window { [k: string]: any }
