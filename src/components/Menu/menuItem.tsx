import React,{useContext} from "react";
import classNames from "classnames";
import { MenuContext } from "./menu";

export interface MenuItemProps {
    index?:string;
    disabled?:boolean;
    className?:string;
    style?:React.CSSProperties;
    children?:React.ReactNode;
}

const MenuItem: React.FC<MenuItemProps> = (props) => {
    const { index, disabled, className, style, children } = props;

    const context = useContext(MenuContext);
    const classes = classNames('menu-item', className, {
        'is-disabled': disabled,
        'is-active': context.index === index
    })

    const handleClick = (e:React.MouseEvent) => {
        if (context.onSelect && !disabled && index){
            context.onSelect(index,e)
        }
       }
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (context.onSelect && !disabled && index){
                context.onSelect(index, e as unknown as React.MouseEvent)
            }
        }
    }
    //只有顶层项参与 roving tabindex；子菜单里的项（index 形如 "1-0"）保持可 Tab 聚焦，
    //否则子菜单展开后键盘用户根本进不去
    const isTopLevel = !index?.includes('-')
    const tabIndex = disabled
        ? -1
        : !isTopLevel || context.focusIndex === index
            ? 0
            : -1

    return (
        <li
            className={classes}
            style={style}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (isTopLevel && index) context.onItemFocus?.(index) }}
            role="menuitem"
            tabIndex={tabIndex}
            aria-disabled={disabled}
        >
            {children}
        </li>
)
}
//裸写 MenuItem.displayName = ... 会成为打包器无法移除的模块顶层副作用，
//把 MenuItem 连同它的依赖一起钉死在使用方产物里；用带 #__PURE__ 的 Object.assign 包一层，
//未被引用时整条语句即可摇除。displayName 是 Menu 识别子组件的依据，不能省。
const MenuItemWithName = /*#__PURE__*/ Object.assign(MenuItem, {
    displayName: 'MenuItem',
})

export default MenuItemWithName