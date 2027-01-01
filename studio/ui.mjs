import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  Columns2,
  ListFilter,
  GitCompareArrows,
  FileDiff,
  Rows3,
  Minus,
  Unlink,
  ArrowDown,
  Mail,
  Calculator,
  TableProperties,
  Redo,
  ScanLine,
  CircleAlert,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Bookmark,
  Boxes,
  Braces,
  ChartColumn,
  ChartColumnBig,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  Clipboard,
  ClipboardCheck,
  Clock,
  CloudOff,
  Command,
  Copy,
  CornerDownLeft,
  Database,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  File,
  FileCheck,
  FileSpreadsheet,
  FileText,
  FileUp,
  Filter,
  Folder,
  FolderOpen,
  Gauge,
  GitBranch,
  Globe,
  HardDrive,
  History,
  House,
  Inbox,
  Info,
  KeyRound,
  Languages,
  Layers,
  Library,
  Lightbulb,
  Link,
  ListChecks,
  Loader,
  Menu,
  MessageCircle,
  MessagesSquare,
  Monitor,
  Moon,
  MoreHorizontal,
  Network,
  NotebookPen,
  PanelLeft,
  PanelRight,
  Paperclip,
  Pencil,
  PieChart,
  Pin,
  Play,
  Plus,
  Presentation,
  Quote,
  Redo2,
  RefreshCcw,
  RotateCcw,
  Save,
  ScanSearch,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquareCheck,
  SquarePen,
  SquareTerminal,
  Star,
  Sun,
  Table2,
  Terminal,
  Trash2,
  TriangleAlert,
  Undo2,
  Upload,
  Users,
  WandSparkles,
  Waypoints,
  Workflow,
  X,
  Zap,
} from 'lucide'
import { t, esc, zh } from './common.mjs'
const icons = {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  Columns2,
  ListFilter,
  GitCompareArrows,
  FileDiff,
  Rows3,
  Minus,
  Unlink,
  ArrowDown,
  Mail,
  Calculator,
  TableProperties,
  Redo,
  ScanLine,
  CircleAlert,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Bookmark,
  Boxes,
  Braces,
  ChartColumn,
  ChartColumnBig,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  Clipboard,
  ClipboardCheck,
  Clock,
  CloudOff,
  Command,
  Copy,
  CornerDownLeft,
  Database,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  File,
  FileCheck,
  FileSpreadsheet,
  FileText,
  FileUp,
  Filter,
  Folder,
  FolderOpen,
  Gauge,
  GitBranch,
  Globe,
  HardDrive,
  History,
  House,
  Inbox,
  Info,
  KeyRound,
  Languages,
  Layers,
  Library,
  Lightbulb,
  Link,
  ListChecks,
  Loader,
  Menu,
  MessageCircle,
  MessagesSquare,
  Monitor,
  Moon,
  MoreHorizontal,
  Network,
  NotebookPen,
  PanelLeft,
  PanelRight,
  Paperclip,
  Pencil,
  PieChart,
  Pin,
  Play,
  Plus,
  Presentation,
  Quote,
  Redo2,
  RefreshCcw,
  RotateCcw,
  Save,
  ScanSearch,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquareCheck,
  SquarePen,
  SquareTerminal,
  Star,
  Sun,
  Table2,
  Terminal,
  Trash2,
  TriangleAlert,
  Undo2,
  Upload,
  Users,
  WandSparkles,
  Waypoints,
  Workflow,
  X,
  Zap,
}

export const $ = (name) => document.getElementById(name)
export const icon = (key, size = 17) => {
  const paths = icons[key] || icons.File
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    size +
    '" height="' +
    size +
    '" class="ico i-' +
    key +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths
      .map(
        ([shape, attrs]) =>
          '<' +
          shape +
          ' ' +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + esc(v) + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
export function btn(act, ico, title, opt = {}) {
  const { c = '', data = {}, hidden = false, disabled = false, tip = '', extra = '', after = '' } = opt
  return (
    '<button type="button" class="btn ' +
    c +
    (hidden ? ' square' : '') +
    '" data-do="' +
    act +
    '" ' +
    (disabled ? 'disabled ' : '') +
    (hidden ? 'aria-label="' + esc(title) + '" ' : '') +
    (tip || hidden ? 'title="' + esc(tip || title) + '" ' : '') +
    extra +
    Object.entries(data)
      .map(([k, v]) => ' data-' + k + '="' + esc(v) + '"')
      .join('') +
    '>' +
    (ico ? icon(ico, opt.size || 17) : '') +
    (hidden ? '' : '<span>' + esc(title) + '</span>') +
    after +
    '</button>'
  )
}
export const mini = (act, ico, title, data = {}, c = 'quiet') =>
  btn(act, ico, title, { hidden: true, data, c })
export function select(name, items, selected, attr = '') {
  return (
    '<select name="' +
    name +
    '" ' +
    attr +
    '>' +
    Object.entries(items)
      .map(
        ([key, v]) =>
          '<option value="' +
          esc(key) +
          '" ' +
          (String(selected) === key ? 'selected' : '') +
          '>' +
          esc(v) +
          '</option>',
      )
      .join('') +
    '</select>'
  )
}
export const label = (title, input, help = '') =>
  '<label class="field"><span>' +
  esc(title) +
  '</span>' +
  input +
  (help ? '<small>' + esc(help) + '</small>' : '') +
  '</label>'
export const field = (name, value = '', attr = '') =>
  '<input name="' + name + '" value="' + esc(value) + '" ' + attr + '>'
export const area = (name, value = '', attr = '') =>
  '<textarea name="' + name + '" ' + attr + '>' + esc(value) + '</textarea>'
export const submit = (title, ico = 'Check', c = 'primary') =>
  '<button type="submit" class="btn ' +
  c +
  '">' +
  (ico ? icon(ico) : '') +
  '<span>' +
  esc(title) +
  '</span></button>'
export const cancel = () => btn('close', '', t('Cancel', '取消'), { c: 'quiet' })
export const check = (name, title, on = false, attr = '') =>
  '<label class="tick"><input type="checkbox" name="' +
  name +
  '" ' +
  (on ? 'checked ' : '') +
  attr +
  '><span>' +
  esc(title) +
  '</span></label>'
export const kindIcon = (k) =>
  ({ compare: 'Columns2', table: 'ChartColumnBig', actions: 'ListChecks', brief: 'NotebookPen' })[k] || 'File'
export const formValues = (form) => Object.fromEntries(new FormData(form))
export const textInto = (id, v) => {
  if ($(id)) $(id).textContent = v
}
let toastId, prev
export function toast(v, error = false) {
  const n = $('notice')
  n.textContent = v
  n.hidden = false
  n.classList.toggle('error', error)
  if ($('dialog').open && error) {
    const target = $('dlg-error')
    if (target) {
      target.textContent = v
      target.hidden = false
      target.scrollIntoView({ block: 'nearest' })
    }
  }
  clearTimeout(toastId)
  toastId = setTimeout(() => (n.hidden = true), error ? 7000 : 3200)
}
export function problem(e) {
  toast(e?.message || String(e), true)
}
export function dialog(title, content, actions = '', opts = {}) {
  const node = $('dialog')
  if (!node.open) prev = document.activeElement
  node.className = opts.c || ''
  node.innerHTML =
    '<div class="dlg-head"><h2 id="dlg-title">' +
    esc(title) +
    '</h2>' +
    mini('close', 'X', t('Close', '关闭')) +
    '</div>' +
    '<form autocomplete="off" data-submit="' +
    (opts.form || 'close') +
    '"><div class="dlg-body">' +
    content +
    '</div><div class="dlg-error" id="dlg-error" role="alert" hidden></div>' +
    (actions ? '<div class="dlg-footer">' + actions + '</div>' : '') +
    '</form>'
  if (!node.open) node.showModal()
  const target = node.querySelector('[autofocus]') || node.querySelector('.dlg-head button')
  target?.focus({ preventScroll: true })
}
export function close() {
  const dialog = $('dialog')
  if (dialog.open && $('notice').classList.contains('error')) {
    $('notice').hidden = true
    clearTimeout(toastId)
  }
  dialog.close()
  dialog.replaceChildren()
  if (prev?.isConnected) prev.focus({ preventScroll: true })
}
export function confirmAction(title, body, callback, action = t('Continue', '继续'), danger = false) {
  dialog(
    title,
    '<p class="question">' + esc(body) + '</p>',
    cancel() + btn('yes', '', action, { c: danger ? 'danger' : 'primary' }),
  )
  $('dialog').querySelector('[data-do=yes]').onclick = async (e) => {
    e.stopPropagation()
    close()
    try {
      await callback()
    } catch (e) {
      problem(e)
    }
  }
}
export function localGet(k, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem('ab3-' + k)) ?? fallback
  } catch {
    return fallback
  }
}
export function localSet(k, v) {
  try {
    localStorage.setItem('ab3-' + k, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function formatDate(n) {
  return new Date(n).toLocaleDateString(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric' })
}
export function safeFileName(raw) {
  return String(raw ?? '').replace(/\.[^.]+$/, '')
}
export const repo = 'https://github.com/hebertzhu/arcbolt'
export const downloads = repo + '/releases/latest'
export const guide = () => repo + '/blob/main/docs/guide' + t('', '.zh-CN') + '.md'
export const external = (url, title, ico = 'ArrowUpRight') =>
  '<a class="btn" href="' +
  esc(url) +
  '" target="_blank" rel="noopener noreferrer"><span>' +
  esc(title) +
  '</span>' +
  icon(ico, 15) +
  '</a>'
