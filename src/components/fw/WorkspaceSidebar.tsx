import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { Armchair, FolderOpen, MessageCircle, Plus, Store } from 'lucide-react';
import { newProject, saveProject } from '@/lib/fw/storage';
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';

export function WorkspaceSidebar() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { setOpenMobile } = useSidebar();
  const close = () => setOpenMobile(false);
  const start = () => {
    const project = newProject();
    saveProject(project);
    close();
    void navigate({ to: '/project/$id', params: { id: project.id } });
  };
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border py-5">
        <SidebarMenu><SidebarMenuItem>
          <SidebarMenuButton asChild tooltip="Framewright" className="font-medium">
            <Link to="/" onClick={close}><Armchair /><span className="font-display text-lg">Framewright</span></Link>
          </SidebarMenuButton>
        </SidebarMenuItem></SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="pt-5">
        <SidebarGroup>
          <SidebarGroupLabel><MessageCircle className="mr-2" />Chat</SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu>
            <SidebarMenuItem><SidebarMenuButton onClick={start} tooltip="Start a new project"><Plus /><span>Start a new project</span></SidebarMenuButton></SidebarMenuItem>
            <SidebarMenuItem><SidebarMenuButton asChild tooltip="Projects" isActive={pathname === '/projects' || pathname.startsWith('/project/')}>
              <Link to="/projects" onClick={close}><FolderOpen /><span>Projects</span></Link>
            </SidebarMenuButton></SidebarMenuItem>
          </SidebarMenu></SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-4">
          <SidebarGroupLabel>Workshops</SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu><SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Chat with workshop" isActive={pathname.startsWith('/workshop-chats')}>
              <Link to="/workshop-chats" onClick={close}><Store /><span>Chat with workshop</span></Link>
            </SidebarMenuButton>
          </SidebarMenuItem></SidebarMenu></SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}