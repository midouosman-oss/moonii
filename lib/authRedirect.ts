import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LANGUAGES } from "@/lib/i18n";
const KEY="moonii:auth-language";
export function authRedirectUrl():string{return Platform.OS==="web"?`${window.location.origin}/auth-callback`:"moonii://auth-callback";}
export async function rememberAuthLanguage(language:string){if(LANGUAGES.some(l=>l.code===language))await AsyncStorage.setItem(KEY,language).catch(()=>{});}
export async function readAuthLanguage():Promise<string|undefined>{const value=await AsyncStorage.getItem(KEY).catch(()=>null);return value&&LANGUAGES.some(l=>l.code===value)?value:undefined;}
export const appleAuthEnabled=process.env.EXPO_PUBLIC_ENABLE_APPLE_AUTH==="true";
