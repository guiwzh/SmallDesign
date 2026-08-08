import React, { useState,createContext,Children,useRef } from "react";
import classNames from "classnames";
import { MenuItemProps } from "./menuItem";


type Menumode = "horizontal" | "vertical";
type SelectCallback=(Index: string,e:React.MouseEvent) => void;
export interface MenuProps {
    defaultIndex?: string; /**默认 active 的菜单项的索引值 */
    className?: string;
    mode?: Menumode;
    style?: React.CSSProperties;
    onSelect?:SelectCallback;
    children?: React.ReactNode;
    defaultOpenSubMenus?: string[]; /**设置子菜单的默认打开 只在纵向模式下生效 */
}

interface ImenuContext {
    index: string;
    onSelect?:SelectCallback;
    mode?: Menumode;
    defaultOpenSubMenus?: string[];
    /**当前可被 Tab 聚焦的顶层项（roving tabindex），其余项只能用方向键到达 */
    focusIndex?: string;
    onItemFocus?: (index: string) => void;
}

export const MenuContext = createContext<ImenuContext>({ index: "0" });
export const Menu: React.FC<MenuProps> = (props) => {
    const { className, mode="horizontal" ,style, children,defaultIndex="0",onSelect,defaultOpenSubMenus=[] } = props;
    const [currentActive, setActive]=useState(defaultIndex);
    //ARIA 规定 menubar 内只应有一个可 Tab 进入的项，其余靠方向键移动
    const [focusIndex, setFocusIndex]=useState(defaultIndex);

    const handleClick = (index: string,e:React.MouseEvent,) =>{
        setActive(index)
        setFocusIndex(index)
        if(onSelect){
            onSelect(index,e)
        }
    }
    const passedContext: ImenuContext = {
        index: currentActive,
        onSelect: handleClick,
        mode,
        defaultOpenSubMenus,
        focusIndex,
        onItemFocus: setFocusIndex
    };//通过useContext将当前菜单的index、onSelect、mode、defaultOpenSubMenus传递给子组件
    const renderChildren = () => {
        return Children.map(children, (child,index) => { 
            const childElement = child as React.FunctionComponentElement<MenuItemProps>;
            if (typeof child !== 'object' || child === null) {
                console.error("Warning: Menu has a child which is not a MenuItem component")
                return null
            }
            const displayName = childElement.type?.displayName
            if(displayName === "MenuItem" || displayName === "SubMenu"){
                return React.cloneElement(childElement, {
                    index: index.toString()
                })
            }else{
                console.error("Warning: Menu has a child which is not a MenuItem component")
            }
            
        });
    }
    const classes = classNames("viking-menu", className, {
        "menu-vertical": mode === "vertical",
        "menu-horizontal": mode !== "vertical",
    });

    //role="menubar" 按 ARIA 规范必须支持方向键在菜单项之间移动焦点
    const menuRef = useRef<HTMLUListElement>(null);

    const getFocusableItems = (): HTMLElement[] => {
        const root = menuRef.current;
        if (!root) return [];
        //只取顶层：普通菜单项本身可聚焦，子菜单则聚焦它的标题
        const nodes = root.querySelectorAll<HTMLElement>(
            ":scope > li.menu-item:not(.submenu-item), :scope > li.submenu-item > .submenu-title"
        );
        return Array.from(nodes).filter(
            (el) => el.getAttribute("aria-disabled") !== "true"
        );
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
        const items = getFocusableItems();
        if (!items.length) return;
        const nextKey = mode === "vertical" ? "ArrowDown" : "ArrowRight";
        const prevKey = mode === "vertical" ? "ArrowUp" : "ArrowLeft";
        const current = items.indexOf(document.activeElement as HTMLElement);
        let target = -1;
        if (e.key === nextKey) {
            target = current < 0 ? 0 : (current + 1) % items.length;
        } else if (e.key === prevKey) {
            target = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
        } else if (e.key === "Home") {
            target = 0;
        } else if (e.key === "End") {
            target = items.length - 1;
        } else {
            return;
        }
        e.preventDefault();
        items[target]?.focus();
    };

    return (
        <ul
            className={classes}
            style={style}
            role="menubar"
            aria-orientation={mode === "vertical" ? "vertical" : "horizontal"}
            ref={menuRef}
            onKeyDown={handleKeyDown}
        >
            <MenuContext.Provider value={passedContext}>
            {renderChildren()}
            </MenuContext.Provider>
        </ul>
    );
}

export default Menu;