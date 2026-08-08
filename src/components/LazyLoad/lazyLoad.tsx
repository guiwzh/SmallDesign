import {
  CSSProperties,
  FC,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

export interface LazyloadProps {
  className?: string;
  style?: CSSProperties;
  placeholder?: ReactNode;
  offset?: string | number;
  width?: number | string;
  height?: string | number;
  onContentVisible?: () => void;
  children: ReactNode;
}

const Lazyload: FC<LazyloadProps> = (props) => {
  const {
    className = "",
    style,
    offset = 0,
    width,
    onContentVisible,
    placeholder,
    height,
    children,
  } = props;

  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  const elementObserver = useRef<IntersectionObserver>();

  //调用方通常传内联函数，放进依赖数组会导致父组件每重渲染一次就重建一个 observer
  //并重复触发一次回调，这里用 ref 固定住
  const onContentVisibleRef = useRef(onContentVisible);
  onContentVisibleRef.current = onContentVisible;

  useEffect(() => {
    //已经可见就不必再观察了
    if (visible) return;

    function lazyLoadHandler(entries: IntersectionObserverEntry[]) {
      const [entry] = entries;
      const { isIntersecting } = entry;

      if (isIntersecting) {
        setVisible(true);
        onContentVisibleRef.current?.();
        elementObserver.current?.disconnect();
      }
    }

    const options = {
      rootMargin: typeof offset === "number" ? `${offset}px` : offset || "0px",
      threshold: 0,
    };

    elementObserver.current = new IntersectionObserver(
      lazyLoadHandler,
      options
    );

    const node = containerRef.current;

    if (node instanceof HTMLElement) {
      elementObserver.current.observe(node);
    }
    return () => {
      elementObserver.current?.disconnect();
    };
  }, [offset, visible]);

  const styles = { height, width, ...style };

  return (
    <div ref={containerRef} className={className} style={styles}>
      {visible ? children : placeholder}
    </div>
  );
};

export default Lazyload;
