import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'The Ring Circle',description:'A little teamwork. Her forever ring.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
