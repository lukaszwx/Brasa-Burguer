import type {ReactNode} from 'react';
import './admin.css';

export default function LayoutAdmin({children}: {children: ReactNode}) {
  return <div className="brasa-admin">{children}</div>;
}
