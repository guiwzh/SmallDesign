import React, { useState,createContext,Children } from "react";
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
}

export const MenuContext = createContext<ImenuContext>({ index: "0" });
export const Menu: React.FC<MenuProps> = (props) => {
    const { className, mode="horizontal" ,style, children,defaultIndex="0",onSelect,defaultOpenSubMenus=[] } = props;
    const [currentActive, setActive]=useState(defaultIndex);

    const handleClick = (index: string,e:React.MouseEvent,) =>{
        setActive(index)
        if(onSelect){
            onSelect(index,e)
        }
    }
    const passedContext: ImenuContext = {   
        index: currentActive, 
        onSelect: handleClick,
        mode,
        defaultOpenSubMenus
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
    return (
        <ul className={classes} style={style} role="menubar">
            <MenuContext.Provider value={passedContext}>
            {renderChildren()}
            </MenuContext.Provider>
        </ul>
    );
}

export default Menu;