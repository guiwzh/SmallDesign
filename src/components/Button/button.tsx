import React from 'react';
import classNames from 'classnames';


export type ButtonSize='lg' | 'sm';
export type ButtonType = 'primary' | 'default' | 'danger' | 'link';

interface BaseButtonProps  {
    className ?: string;
    disabled?: boolean;
    size?: ButtonSize;
    btnType?: ButtonType;
    href?: string;
}

type NativeButtonProps = React.ButtonHTMLAttributes<HTMLElement>
type AnchorButtonProps = React.AnchorHTMLAttributes<HTMLElement>
export type ButtonProps = Partial<NativeButtonProps & AnchorButtonProps> & BaseButtonProps;

export const Button = React.forwardRef<HTMLElement, ButtonProps>((props, ref) => {

    const { className, disabled=false, size, btnType='default', href, children, onClick, type, ...restProps} = props;
    const classes = classNames('btn', className, {
        [`btn-${btnType}`]: btnType,
        [`btn-${size}`]: size,
        'disabled': disabled,
    });

    const handleClick = (e: React.MouseEvent<HTMLElement>) => {
        //<a> 上的 disabled 属性是无效的，禁用态必须自己拦
        if (disabled) {
            e.preventDefault()
            return
        }
        onClick?.(e)
    }

    if(btnType === 'link' && href) {
        return (
            <a
                ref={ref as React.Ref<HTMLAnchorElement>}
                className={classes}
                href={disabled ? undefined : href}
                aria-disabled={disabled || undefined}
                tabIndex={disabled ? -1 : undefined}
                onClick={handleClick}
                {...restProps}
            >
                {children}
            </a>
        )
    } else {
        return (
            <button
                ref={ref as React.Ref<HTMLButtonElement>}
                className={classes}
                disabled={disabled}
                //不显式指定的话，浏览器默认是 type="submit"，放进表单里点一下就会提交
                type={type ?? 'button'}
                onClick={handleClick}
                {...restProps}
            >
                {children}
            </button>
        )
    }
})
//同 menuItem：用 #__PURE__ 包住，避免顶层赋值阻断 tree-shaking
const ButtonWithName = /*#__PURE__*/ Object.assign(Button, {
    displayName: 'Button',
});

export default ButtonWithName;