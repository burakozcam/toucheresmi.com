'use client';
import {useState,type ReactNode} from 'react';
export default function WorkspaceDetails({title,children}:{title:string;children:ReactNode}){const [open,setOpen]=useState(false);return <details className="management-panel" onToggle={event=>setOpen(event.currentTarget.open)}><summary data-help-id="panel-workspace-details-1">{title}</summary>{open&&children}</details>;}
