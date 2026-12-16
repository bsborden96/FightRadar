import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"FightRadar | The fight is on",description:"UFC and major boxing schedules, fight cards, and results.",manifest:"/manifest.webmanifest",appleWebApp:{capable:true,statusBarStyle:"black-translucent",title:"FightRadar"},icons:{apple:"/icon-192.png",icon:"/favicon.svg?v=2"}};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#111920"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
