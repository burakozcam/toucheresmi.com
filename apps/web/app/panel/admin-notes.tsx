"use client";
import NoteWorkspace from '../note-workspace';
export default function AdminNotes({token}:{token:string}){return <NoteWorkspace key={token} token={token} admin/>}
