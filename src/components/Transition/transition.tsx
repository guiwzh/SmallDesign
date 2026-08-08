import React, { ReactNode, useRef } from 'react'
import { CSSTransition } from 'react-transition-group'
import { CSSTransitionProps } from 'react-transition-group/CSSTransition'

type AnimationName = 'zoom-in-top' | 'zoom-in-left' | 'zoom-in-bottom' | 'zoom-in-right'

//显式指定泛型参数：默认是 undefined，那样 nodeRef 的类型会退化成 Ref<undefined>
export type TransitionProps = CSSTransitionProps<HTMLElement> & {
  animation?: AnimationName,
  wrapper?: boolean,//通过wrapper添加一层div标签，解决重复设置transform，导致动画效果消失的问题
  children?: ReactNode
}

const REACT_FORWARD_REF = Symbol.for('react.forward_ref')

/**子节点能否接住 ref。接不住的话 nodeRef 永远是 null，CSSTransition 会静默不加动画类 */
const canHoldRef = (element: React.ReactElement): boolean => {
  const type = element.type as unknown as {
    $$typeof?: symbol
    prototype?: { isReactComponent?: unknown }
  }
  if (typeof element.type === 'string') return true //原生 DOM 元素
  if (type?.$$typeof === REACT_FORWARD_REF) return true //forwardRef 组件
  if (type?.prototype?.isReactComponent) return true //class 组件
  return false
}

/**把多个 ref 合成一个，避免我们的 nodeRef 顶掉子节点原本的 ref */
const mergeRefs =
  <T,>(...refs: Array<React.Ref<T> | undefined | null>) =>
  (node: T | null) => {
    refs.forEach((ref) => {
      if (!ref) return
      if (typeof ref === 'function') ref(node)
      else (ref as React.MutableRefObject<T | null>).current = node
    })
  }

/**
 * 动画过渡封装。
 *
 * 必须给 CSSTransition 传 nodeRef：不传的话 react-transition-group@4 会退回
 * ReactDOM.findDOMNode，而该 API 在 React 19 中已被移除，一旦触发过渡就会抛
 * "findDOMNode is not a function"。
 *
 * 子节点若接不住 ref（普通函数组件），本组件会自动包一层 div —— 否则 nodeRef 拿不到
 * 节点，动画会毫无提示地失效。也可以显式传 wrapper 强制包一层。
 */
const Transition: React.FC<TransitionProps> = (props) => {
  const {
    children,
    classNames,
    animation,
    wrapper,
    nodeRef: nodeRefFromProps,
    unmountOnExit=true,//该属性可以根据in属性的true和false实现子节点的挂载与卸载，从而无需自行添加display:none与block的转换
    appear=true,
    ...restProps
  } = props

  const internalRef = useRef<HTMLElement>(null)
  const nodeRef =
    (nodeRefFromProps as React.RefObject<HTMLElement> | undefined) ?? internalRef

  const wrapped = (
    <div ref={nodeRef as React.RefObject<HTMLDivElement>}>{children}</div>
  )

  let child: ReactNode
  if (wrapper || !React.isValidElement(children) || !canHoldRef(children)) {
    child = wrapped
  } else {
    //React 19 把 ref 放在 props 里，React 18 放在 element.ref 上，两处都要照顾到
    const element = children as React.ReactElement & { ref?: React.Ref<HTMLElement> }
    const childRef =
      (element.props as { ref?: React.Ref<HTMLElement> })?.ref ?? element.ref
    child = React.cloneElement(element, {
      ref: mergeRefs<HTMLElement>(nodeRef, childRef),
    } as never)
  }

  return (
    <CSSTransition
      classNames = { classNames ? classNames : animation}
      unmountOnExit={unmountOnExit}
      appear={appear}
      nodeRef={nodeRef}
      {...restProps}
    >
      {child}
    </CSSTransition>
  )
}

export default Transition
