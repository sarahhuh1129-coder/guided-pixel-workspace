import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Home, ImageIcon, LoaderCircle, RefreshCw } from 'lucide-react';
import type { GeneratedImage, Project } from '@/lib/fw/types';
import { MATERIALS } from '@/lib/fw/template';
import { imageInput, visualSignature } from '@/lib/fw/imagePrompt';
import { loadImageHistory, saveImageHistory } from '@/lib/fw/imageHistory';
import { streamImage } from '@/lib/stream-image';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { useCustomer, CustomerAccount } from './CustomerAccount';
import { getImageUsage } from '@/lib/fw/imageQuota.functions';
import { imageUsageDay } from '@/lib/fw/imageQuota';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export function useAiImage(project: Project | null) {
  const { user } = useCustomer();
  const getUsage = useServerFn(getImageUsage);
  const [quotaOpen, setQuotaOpen] = useState(false);
  const [day, setDay] = useState(imageUsageDay());
  const usage = useQuery({ queryKey: ['image-usage', user?.id, day], queryFn: () => getUsage(), enabled: Boolean(user), refetchOnWindowFocus: true, staleTime: 0, retry: false });
  useEffect(() => {
    const reset = usage.data?.resetsAt;
    if (!reset) return;
    const timer = setTimeout(() => { setDay(imageUsageDay()); setQuotaOpen(false); }, Math.max(1, new Date(reset).getTime() - Date.now() + 50));
    return () => clearTimeout(timer);
  }, [usage.data?.resetsAt]);
  const accountId = user?.id;
  const historyKey = project ? (accountId ? `${project.id}:${accountId}` : project.id) : '';
  const quotaRef = useRef(usage);
  quotaRef.current = usage;
  const accountRef = useRef(accountId);
  accountRef.current = accountId;
  const requestHeaders = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error('Sign in to create AI pictures.');
    return { Authorization: `Bearer ${data.session.access_token}`, 'x-image-request-id': crypto.randomUUID() };
  };
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'queued' | 'creating' | 'done' | 'error'>('idle');
  const [partial, setPartial] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const current = useRef(project);
  current.current = project;
  const last = useRef('');
  const running = useRef(false);
  const paused = useRef(false);
  const again = useRef(false);
  const projectId = project?.id;
  const signature = project ? visualSignature(imageInput(project)) : '';
  const enabled = Boolean(project?.answers.direction);
  const snapshot = useRef<string | null>(null);
  const setSnapshot = useCallback((dataUrl: string) => { snapshot.current = dataUrl; }, []);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setReady(false);
    paused.current = false;
    setHistory([]); setSelected(null); setError(null); setPartial(null); setPhase('idle');
    void loadImageHistory(historyKey).then((images) => {
      if (!active) return;
      setHistory(images);
      setSelected(images[0]?.id ?? null);
      last.current = images[0]?.signature ?? '';
      setReady(true);
    }).catch(() => {
      if (!active) return;
      setReady(true);
      setSaveError('Picture history cannot be saved in this browser.');
    });
    return () => { active = false; };
  }, [projectId, historyKey]);

  const generate = useCallback(async (force = false) => {
    const p = current.current;
    if (!p || !p.answers.direction || paused.current || !accountRef.current) return;
    const owner = accountRef.current;
    const quota = quotaRef.current.data;
    if (!quota) return;
    if (quota.used + quota.pending >= quota.limit) {
      if (quota.used >= quota.limit) setQuotaOpen(true);
      return;
    }
    if (running.current) { again.current = force; return; }
    const input = imageInput(p);
    const key = visualSignature(input);
    if (!force && last.current === key) return;
    running.current = true;
    last.current = key;
    setPhase('creating');
    setError(null);
    setPartial(null);
    let completed: string | null = null;
    try {
      const headers = await requestHeaders();
      await streamImage('/api/generate-image', input, (data, final) => {
        if (current.current?.id !== p.id || accountRef.current !== owner) return;
        if (final) completed = data;
        setPartial(data);
      }, undefined, headers);
      if (!completed) throw new Error('No finished picture was returned.');
      if (current.current?.id !== p.id || accountRef.current !== owner) return;
      const image: GeneratedImage = { id: crypto.randomUUID(), dataUrl: completed, signature: key, at: Date.now(), label: `${MATERIALS[p.design.material].label} · ${p.design.width} × ${p.design.height} cm` };
      setHistory((images) => {
        const next = [image, ...images].slice(0, 6);
        void saveImageHistory(`${p.id}:${owner}`, next).catch(() => setSaveError('This picture is visible, but could not be saved on this device.'));
        return next;
      });
      setSelected(image.id);
      setPartial(null);
      setPhase('done');
    } catch (failure) {
      if (current.current?.id !== p.id || accountRef.current !== owner) return;
      const message = failure instanceof Error ? failure.message : 'The picture could not be created.';
      setError(message);
      setPartial(null);
      setPhase('error');
      // No automatic retries after an error; explicit customer action is required.
      paused.current = true;
    } finally {
      void quotaRef.current.refetch();
      running.current = false;
      if (!paused.current && (again.current || (current.current && visualSignature(imageInput(current.current)) !== key))) {
        again.current = false;
        setRevision((value) => value + 1);
      }
    }
  }, []);

  useEffect(() => {
    if (!ready || !enabled || !accountId || !usage.data || usage.data.used + usage.data.pending >= usage.data.limit || paused.current || running.current || last.current === signature) return;
    setPhase('queued');
    const timer = setTimeout(() => { void generate(); }, 1500);
    return () => clearTimeout(timer);
  }, [ready, enabled, signature, revision, generate, accountId, usage.data]);

  const placeInRoom = async () => {
    const p = current.current;
    const room = p?.photos[0]?.dataUrl;
    if (!p || !room || running.current || !accountRef.current) return;
    const owner = accountRef.current;
    const quota = quotaRef.current.data;
    if (!quota) return;
    if (quota.used + quota.pending >= quota.limit) { if (quota.used >= quota.limit) setQuotaOpen(true); return; }
    if (!snapshot.current) { setError('Open the 3D model view once so its picture can be used.'); setPhase('error'); return; }
    running.current = true;
    paused.current = true; // don't auto-start concept pictures over this one
    setPhase('creating'); setError(null); setPartial(null);
    let completed: string | null = null;
    try {
      const form = new FormData();
      form.append('design', JSON.stringify(imageInput(p).design));
      form.append('room', await (await fetch(room)).blob(), 'room.jpg');
      form.append('model3d', await (await fetch(snapshot.current)).blob(), 'model.png');
      form.append('partial_images', '1');
      const headers = await requestHeaders();
      await streamImage('/api/place-image', form, (data, final) => {
        if (current.current?.id !== p.id || accountRef.current !== owner) return;
        if (final) completed = data;
        setPartial(data);
      }, undefined, headers);
      if (!completed) throw new Error('No finished picture was returned.');
      if (current.current?.id !== p.id || accountRef.current !== owner) return;
      const image: GeneratedImage = { id: crypto.randomUUID(), dataUrl: completed, signature: visualSignature(imageInput(p)), at: Date.now(), label: `In your room · ${MATERIALS[p.design.material].label}`, kind: 'room' };
      setHistory((images) => {
        const next = [image, ...images].slice(0, 6);
        void saveImageHistory(`${p.id}:${owner}`, next).catch(() => setSaveError('This picture is visible, but could not be saved on this device.'));
        return next;
      });
      setSelected(image.id); setPartial(null); setPhase('done');
    } catch (failure) {
      if (current.current?.id !== p.id || accountRef.current !== owner) return;
      setError(failure instanceof Error ? failure.message : 'The room picture could not be created.');
      setPartial(null); setPhase('error');
    } finally { running.current = false; void quotaRef.current.refetch(); }
  };
  const regenerate = () => {
    paused.current = false;
    void generate(true);
  };
  return { history, phase, partial, error, saveError, selected, setSelected, regenerate, placeInRoom, setSnapshot,
    signedIn: Boolean(accountId), usage: usage.data, usageError: usage.isError, refreshUsage: () => void usage.refetch(), quotaOpen, setQuotaOpen,
    image: history.find((image) => image.id === selected) ?? history[0],
    working: phase === 'queued' || phase === 'creating', signature };
}

export type AiImageState = ReturnType<typeof useAiImage>;
export function PreviewSwitch({ value, onChange }: { value: '3d' | 'image'; onChange: (value: '3d' | 'image') => void }) {
  return <div className="inline-flex shrink-0 gap-1 rounded-md border bg-card p-1" role="group" aria-label="Furniture preview">
    <Button size="sm" variant={value === '3d' ? 'default' : 'ghost'} aria-pressed={value === '3d'} onClick={() => onChange('3d')}><Box />3D model</Button>
    <Button size="sm" variant={value === 'image' ? 'default' : 'ghost'} aria-pressed={value === 'image'} onClick={() => onChange('image')}><ImageIcon />AI image</Button>
  </div>;
}

export function AiImagePanel({ state, enabled, roomPhoto }: { state: AiImageState; enabled: boolean; roomPhoto?: string | undefined }) {
  const url = state.partial ?? state.image?.dataUrl;
  const stale = state.image && state.image.kind !== 'room' && state.image.signature !== state.signature;
  return <div className="flex h-full min-h-0 flex-col" aria-label="AI furniture picture">
    <Dialog open={state.quotaOpen} onOpenChange={state.setQuotaOpen}><DialogContent className="max-w-sm"><DialogHeader><DialogTitle>You used up your tokens.</DialogTitle><DialogDescription>5 of 5 pictures completed today. Your allowance resets at midnight UTC.</DialogDescription></DialogHeader><Button onClick={() => state.setQuotaOpen(false)}>Back to my design</Button></DialogContent></Dialog>
    <div className="relative min-h-0 flex-1 overflow-hidden">
      {url ? <img src={url} alt={state.partial ? 'Furniture picture being created' : state.image?.label ?? 'AI furniture concept'} className={cn('h-full w-full object-contain transition-[filter] duration-700 motion-reduce:transition-none', state.partial ? 'blur-2xl' : 'blur-0')} /> : <div className="grid h-full place-items-center p-4 text-center text-muted-foreground"><ImageIcon className="h-10 w-10" aria-hidden /></div>}
      {state.working && <div className="absolute inset-0 grid place-items-center"><div role="status" className="flex items-center gap-2 rounded-md bg-card/95 px-4 py-3 text-sm"><LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />{state.partial ? 'Image creating…' : 'Image being created…'}</div></div>}
      {!enabled && <p className="absolute inset-x-4 bottom-4 text-center text-sm text-muted-foreground">Your picture will appear once you choose a design direction.</p>}
      {state.error && <div role="alert" className="absolute inset-x-3 bottom-3 rounded-md border border-destructive/30 bg-card/95 p-3 text-sm text-destructive">{state.error}</div>}
    </div>
    <div className="shrink-0 border-t bg-card px-3 py-2">
      {!state.signedIn && <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Sign in for your five daily AI pictures.</span><CustomerAccount /></div>}
      {state.signedIn && <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        {state.usage ? <><span aria-label="Daily image usage">{state.usage.used}/5 pictures today{state.usage.pending > 0 && ` · ${state.usage.pending} creating`}</span><span>Resets midnight UTC</span></> : <span>{state.usageError ? 'Image allowance unavailable' : 'Checking image allowance…'}</span>}
        {state.usageError && <Button variant="ghost" size="sm" onClick={state.refreshUsage}>Retry</Button>}
        {state.usage && state.usage.used >= state.usage.limit && <Button variant="ghost" size="sm" onClick={() => state.setQuotaOpen(true)}>Daily limit reached</Button>}
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-[11px] text-muted-foreground">AI impression · not to scale{stale && !state.partial && <span className="block">Earlier design</span>}</div>
        <div className="flex shrink-0 gap-2">
          {roomPhoto && <Button size="sm" disabled={!enabled || state.working || !state.signedIn || !state.usage} onClick={() => void state.placeInRoom()}><Home />Place in my room</Button>}
          <Button variant="outline" size="sm" disabled={!enabled || state.working || !state.signedIn || !state.usage} onClick={state.regenerate}><RefreshCw />Regenerate</Button>
        </div>
      </div>
      {state.saveError && <p className="mt-1 text-xs text-destructive">{state.saveError}</p>}
      {state.history.length > 0 && <div className="mt-2 flex gap-2 overflow-x-auto" aria-label="Generated-image history">{state.history.map((image, index) => <Button key={image.id} variant="ghost" onClick={() => state.setSelected(image.id)} title={image.label} aria-label={`View picture ${index + 1}: ${image.label}`} aria-pressed={state.image?.id === image.id} className={cn('h-12 w-16 shrink-0 overflow-hidden rounded-md border p-0', state.image?.id === image.id && 'border-primary ring-1 ring-primary')}><img src={image.dataUrl} alt="" className="h-full w-full object-cover" /></Button>)}</div>}
    </div>
  </div>;
}
