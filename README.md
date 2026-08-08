# @guiwzh/small-design

一套轻量级 React 组件库，基于 React 18 + TypeScript + SCSS 构建。

## 安装

```bash
npm install @guiwzh/small-design
```

### Peer Dependencies

需要确保项目中已安装以下依赖：

```bash
npm install react react-dom
```

## 使用

```tsx
import { Button, Menu, AutoComplete } from '@guiwzh/small-design'
import '@guiwzh/small-design/dist/index.css'
```

### 样式说明

`dist/index.css` **只包含组件自身的样式**，所有选择器都限定在本库的类名下，不会改动你项目里的 `body`、`h1`~`h6`、`a`、`ul` 等全局元素。

如果你的项目还没有任何 CSS reset，可以另外引入本库附带的那份（基于 Bootstrap Reboot）：

```tsx
import '@guiwzh/small-design/dist/reset.css'  // 可选
```

它会改写全局元素样式，**引入前请确认不会和你现有的样式方案冲突**。组件本身不依赖它。

## 组件列表

### Button

页面中最常用的按钮元素，支持 HTML 中 button 和 a 链接的所有属性。

```tsx
<Button btnType="primary" size="lg">Primary Button</Button>
<Button btnType="link" href="https://example.com">Link</Button>
```

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| btnType | 按钮类型 | `'primary' \| 'default' \| 'danger' \| 'link'` | `'default'` |
| size | 按钮尺寸 | `'lg' \| 'sm'` | - |
| disabled | 是否禁用 | `boolean` | `false` |
| href | 链接地址（btnType 为 link 时生效） | `string` | - |

### Menu

导航菜单，支持横向与纵向两种模式，支持下拉子菜单。

```tsx
<Menu defaultIndex="0" mode="horizontal" onSelect={(index) => {}}>
  <Menu.Item>首页</Menu.Item>
  <Menu.Item>文档</Menu.Item>
  <Menu.SubMenu title="更多">
    <Menu.Item>选项一</Menu.Item>
    <Menu.Item>选项二</Menu.Item>
  </Menu.SubMenu>
</Menu>
```

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| mode | 菜单方向 | `'horizontal' \| 'vertical'` | `'horizontal'` |
| defaultIndex | 默认激活项索引 | `string` | `'0'` |
| defaultOpenSubMenus | 默认展开的子菜单（纵向模式） | `string[]` | `[]` |
| onSelect | 选中回调 | `(index: string, e: MouseEvent) => void` | - |

### AutoComplete

搜索输入框，支持异步建议、防抖、缓存、键盘导航。

```tsx
<AutoComplete
  fetchSuggestions={(query) => fetch(`/api/search?q=${query}`).then(r => r.json())}
  onSelect={(item) => console.log(item)}
  debounceTime={300}
/>
```

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| fetchSuggestions | 获取建议的函数 | `(str: string) => DataSourceType[] \| Promise<DataSourceType[]>` | 必填 |
| onSelect | 选中建议回调 | `(item: DataSourceType) => void` | - |
| onChange | 输入变化回调 | `(str: string) => void` | - |
| onError | 请求错误回调 | `(error: unknown) => void` | - |
| renderOption | 自定义建议项渲染 | `(item: DataSourceType) => ReactElement` | - |
| debounceTime | 防抖时间(ms) | `number` | `300` |
| expireTime | 缓存过期时间(ms)，设为 `0` 可关闭缓存 | `number` | `3600000` |
| cacheKey | 缓存分区名 | `string` | `'default'` |

建议结果会缓存到 `localStorage`，键名统一带 `small-design:autocomplete:` 前缀，不会与你自己存的数据冲突。

同一页面上若有多个数据源不同的 `AutoComplete`，**必须给它们传不同的 `cacheKey`**，否则相同的查询词会读到对方的结果：

```tsx
<AutoComplete cacheKey="city" fetchSuggestions={searchCity} />
<AutoComplete cacheKey="user" fetchSuggestions={searchUser} />
```

不想要缓存就传 `expireTime={0}`。

### Upload

文件上传组件，支持点击和拖拽上传，带进度展示和取消功能。

```tsx
<Upload
  action="https://api.example.com/upload"
  onSuccess={(data, file) => {}}
  onError={(err, file) => {}}
  multiple
  drag
>
  拖拽文件到此处上传
</Upload>
```

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| action | 上传地址 | `string` | 必填 |
| beforeUpload | 上传前校验 | `(file: File) => boolean \| Promise<File>` | - |
| onprogress | 上传进度回调 | `(percentage: number, file: UploadFile) => void` | - |
| onSuccess | 上传成功回调 | `(data: any, file: UploadFile) => void` | - |
| onError | 上传失败回调 | `(err: any, file: UploadFile) => void` | - |
| onExceed | 超出限制回调 | `(message: string) => void` | - |
| drag | 是否启用拖拽上传 | `boolean` | `false` |
| multiple | 是否支持多文件 | `boolean` | `false` |
| accept | 接受的文件类型，点选与拖拽两条路径都会校验 | `string` | - |
| maxsize | 单个文件大小限制(MB) | `number` | - |
| maxnum | 文件数量上限，按列表**累计**计算 | `number` | - |
| limit | 并发请求数上限 | `number` | `Infinity` |
| failednums | 失败重试次数 | `number` | `0` |
| customRequest | 自定义上传实现 | `(options: UploadRequestOptions) => UploadRequestReturn` | 内置 XHR |
| onRemove | 移除文件回调 | `(file: UploadFile) => void` | - |

几点行为说明：

- `beforeUpload` 返回 `Promise<File>` 时，**会采用 resolve 出来的文件**上传，可用于压缩、改名等场景；返回 `false` 或 reject 则跳过该文件。
- `maxnum` 按列表里已有的文件累计校验，超出时整批拒绝并触发 `onExceed`。
- `accept` 对拖拽进来的文件同样生效（原生 `<input accept>` 管不到拖拽）。
- `multiple` 为 `false` 时，一次拖入多个文件只会取第一个。

### Icon

内置图标组件，基于内联 SVG，**无任何外部图标库依赖**，装上即可用。

```tsx
<Icon icon="spinner" spin theme="primary" />
<Icon icon="check-circle" theme="success" />
```

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| icon | 图标名 | `IconName` | 必填 |
| theme | 主题色 | `ThemeProps` | - |
| spin | 持续旋转，用于 loading | `boolean` | `false` |
| title | 无障碍标题，传了才会暴露给读屏软件 | `string` | - |

内置 7 个图标：`file-alt`、`spinner`、`check-circle`、`times-circle`、`times`、`angle-down`、`search`。

图标尺寸跟随字号（`1em`），颜色走 `currentColor`，所以用普通 CSS 就能控制：

```tsx
<Icon icon="search" style={{ fontSize: 24, color: '#f60' }} />
```

需要其它图标时，直接写自己的 SVG 即可 —— 本库不再承担图标集的职责。

### Input

增强输入框，支持前缀、后缀和图标。

```tsx
<Input prepend="https://" append=".com" />
<Input icon="search" />
```

`icon` 取值为内置图标名（`IconName`）。

### Progress

进度条组件。

```tsx
<Progress percent={60} theme="success" />
```

### LazyLoad

懒加载组件，子元素进入可视区域时才渲染。

```tsx
<LazyLoad>
  <img src="large-image.jpg" />
</LazyLoad>
```

### Transition

动画过渡封装组件。

```tsx
<Transition in={show} timeout={300} animation="zoom-in-top">
  <div>内容</div>
</Transition>
```

## Hooks

### useDebounce

```tsx
const debouncedValue = useDebounce(inputValue, 300)
```

### useClickOutside

```tsx
const ref = useRef(null)
useClickOutside(ref, () => { /* 点击外部时触发 */ })
```

## 开发

```bash
# 启动开发服务器
npm start

# 构建库
npm run build

# 运行测试
npm test
```

## License

MIT
