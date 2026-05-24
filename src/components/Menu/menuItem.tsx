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
    return (
        <li
            className={classes}
            style={style}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            role="menuitem"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
        >
            {children}
        </li>
)
}
MenuItem.displayName = 'MenuItem'
export default MenuItem