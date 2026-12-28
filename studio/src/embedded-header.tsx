import type {ReactNode} from 'react';
import {DropdownMenu} from 'radix-ui';
import {Braces,Download,Ellipsis,Languages,LayoutTemplate,Pencil,Redo2,Rocket,Save,Type,Undo2} from 'lucide-react';
import {Button} from './ui/button';
import {useUi} from './interface-context';
import {useStudioPortal} from './host';

type View='editor'|'gallery'|'translations';
const views=[['editor','Éditeur',Pencil],['gallery','Modèles',LayoutTemplate],['translations','Traductions',Languages]] as const;

interface EmbeddedHeaderProps {
  readonly view:View; readonly onView:(view:View)=>void;
  readonly busy:boolean; readonly saving:boolean; readonly onSave?:()=>void;
  readonly canUndo:boolean; readonly canRedo:boolean; readonly onUndo:()=>void; readonly onRedo:()=>void;
  readonly onPublish?:()=>void; readonly onExport:()=>void; readonly onJson:()=>void;
  readonly gallery:boolean; readonly onSaveTemplate:()=>void; readonly onExportApplication:()=>void;
  readonly children?:ReactNode;
}

/** Toolbar for a host application, which already shows its own title. */
export function EmbeddedHeader(props:EmbeddedHeaderProps){
  const ui=useUi(),portal=useStudioPortal(),{busy}=props;
  const actions=[
    ['Exporter le projet',Download,props.onExport],
    ...(props.gallery?[['Enregistrer comme modèle',Save,props.onSaveTemplate] as const]:[]),
    ['Écrans React/Next',Type,props.onExportApplication],
    ['JSON',Braces,props.onJson],
  ] as const;
  return <header className="studio-header">
    <div className="studio-views" role="group" aria-label={ui('Vues du Studio')}>{views.filter(([id])=>props.gallery||id!=='gallery').map(([id,label,Icon])=><Button key={id} variant={props.view===id?'secondary':'ghost'} size="sm" aria-pressed={props.view===id} disabled={busy} onClick={()=>props.onView(id)}><Icon size={15}/>{ui(label)}</Button>)}</div>
    <div className="header-actions">
      {props.view==='editor'&&props.children}
      <Button variant="ghost" size="icon" aria-label={ui('Annuler')} disabled={busy||!props.canUndo} onClick={props.onUndo}><Undo2 size={17}/></Button>
      <Button variant="ghost" size="icon" aria-label={ui('Rétablir')} disabled={busy||!props.canRedo} onClick={props.onRedo}><Redo2 size={17}/></Button>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild><Button variant="ghost" size="icon" aria-label={ui('Autres actions')} disabled={busy}><Ellipsis size={17}/></Button></DropdownMenu.Trigger>
        <DropdownMenu.Portal container={portal}><DropdownMenu.Content className="actions-menu" align="end" sideOffset={6}>{actions.map(([label,Icon,run])=><DropdownMenu.Item key={label} onSelect={run}><Icon size={15}/>{ui(label)}</DropdownMenu.Item>)}</DropdownMenu.Content></DropdownMenu.Portal>
      </DropdownMenu.Root>
      {props.onSave&&<Button variant={props.onPublish?'outline':'default'} size="sm" disabled={props.saving||busy} onClick={props.onSave}>{props.saving?ui('Enregistrement…'):ui('Enregistrer')}</Button>}
      {props.onPublish&&<Button size="sm" disabled={busy} onClick={props.onPublish}><Rocket size={15}/>{ui('Publication')}</Button>}
    </div>
  </header>;
}
