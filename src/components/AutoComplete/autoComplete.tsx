import React, {FC,useState,ChangeEvent ,ReactElement, useEffect, useRef, useId} from 'react'
import Input,{InputProps} from '../Input/input'
import Icon from '../Icon/icon';
import useDebounce from '../../hooks/useDebounce';
import classNames from 'classnames';
import useClickOutside from '../../hooks/useClickOutside';
export interface DataSourceType {
    value: string;
    [key: string]: unknown;
  }
// export type DataSourceType<T = {}> = T & DataSourceObject

//缓存键统一加前缀，避免用户输入的内容（如 "token"、"user"）直接当作 key
//去覆盖、甚至读坏宿主应用自己存在 localStorage 里的数据
const CACHE_PREFIX = 'small-design:autocomplete'

//localStorage 在 SSR、隐私模式、被策略禁用、配额耗尽等情况下都可能抛错，
//缓存只是锦上添花，任何一步失败都应当安静地退化成「不缓存」
const safeStorage = {
    get(key: string): string | null {
        try {
            if (typeof window === 'undefined') return null
            return window.localStorage.getItem(key)
        } catch {
            return null
        }
    },
    set(key: string, value: string): void {
        try {
            if (typeof window === 'undefined') return
            window.localStorage.setItem(key, value)
        } catch {
            /* 配额满或被禁用，放弃写入即可 */
        }
    },
    remove(key: string): void {
        try {
            if (typeof window === 'undefined') return
            window.localStorage.removeItem(key)
        } catch {
            /* 同上 */
        }
    },
}

interface CacheEntry {
    value: DataSourceType[];
    expiry: number;
}

//只接受形状正确的缓存，读到脏数据（比如 key 撞上了宿主应用的值）直接判为未命中
const readCache = (key: string): CacheEntry | null => {
    const raw = safeStorage.get(key)
    if (!raw) return null
    try {
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.value) && typeof parsed.expiry === 'number') {
            return parsed as CacheEntry
        }
    } catch {
        /* 不是合法 JSON，按未命中处理 */
    }
    safeStorage.remove(key)
    return null
}

export interface AutoCompleteProps extends Omit<InputProps,'onSelect' | 'onChange' | 'value'> {
    value?: string;
    fetchSuggestions: (string: string) => DataSourceType[] | Promise<DataSourceType[]>;
    onSelect?: (item: DataSourceType) => void;
    onChange?: (str:string) => void;
    onEnterDown?: (item: DataSourceType) => void;
    onError?: (error: unknown) => void;
    renderOption?: (item: DataSourceType) => ReactElement;
    debounceTime?: number;
    /**建议结果的缓存时长(ms)，设为 0 或负数可完全关闭缓存 */
    expireTime?: number;
    /**缓存分区名。同一页面上数据源不同的多个 AutoComplete 必须传不同的值，否则会互相读到对方的结果 */
    cacheKey?: string;
}

/** @deprecated 拼写有误，请改用 AutoCompleteProps。保留是为了不破坏已有代码。 */
export type AutoCompletProps = AutoCompleteProps

export const AutoComplete: FC<AutoCompleteProps> = (props) => {
    const {value,fetchSuggestions,onSelect,onChange,onEnterDown,onError,renderOption,style,debounceTime=300,expireTime=3600000,cacheKey='default',...restprops} = props;

    const [inputValue,setInputValue] = useState(value || '');
    const [suggestions,setSuggestions] = useState<DataSourceType[]>([]);
    const [loading, setloading] = useState(false);
    const [highlightIndex,sethighlightIndex]= useState(-1);
    const [isFocus,setisFocus] = useState(true);

    //id 必须按实例生成，写死的话同页多个组件会撞 id，
    //aria-controls / aria-activedescendant 会指到别的组件上，读屏直接读错
    const instanceId = useId();
    const listboxId = `${instanceId}-listbox`;
    const optionId = (index: number) => `${instanceId}-option-${index}`;

    const componentRef = useRef<HTMLDivElement>(null);
    const triggerSearch = useRef(false);
    const fetchId = useRef(0);
    const intialInputvalue = useRef(value || '');//记录当前输入框不是通过Arraydown与Arrayup方法改变时的值
    //调用方通常直接传内联箭头函数，若把它们放进 effect 依赖，每次 render 身份都会变，
    //会形成 请求 -> setState -> render -> 请求 的死循环，所以用 ref 固定住
    const fetchSuggestionsRef = useRef(fetchSuggestions);
    fetchSuggestionsRef.current = fetchSuggestions;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    const debouncedValue = useDebounce(inputValue,debounceTime);//使用该hooks，将inputValue的值进行防抖处理
    useClickOutside(componentRef,()=>{setisFocus(false)});//使用该hooks，使得点击组件外部时，将suggestions清空
    useEffect(()=>{
        const query = debouncedValue.trim();
        const cacheEnabled = expireTime > 0;
        const storageKey = `${CACHE_PREFIX}:${cacheKey}:${query}`;
        function getData(){

            async function fetchData(){
                fetchId.current++;
                if(query){
                    const Id=fetchId.current;
                    setloading(true)
                    setSuggestions([])
                    try{
                        const results = await fetchSuggestionsRef.current(query);

                        if( Id === fetchId.current && results){
                            setloading(false)
                            setSuggestions(results)
                            if(cacheEnabled){
                                const item: CacheEntry = {
                                    value: results,  // 实际数据
                                    expiry: Date.now() + expireTime, // 当前时间加上过期时长 (单位毫秒)
                                };
                                safeStorage.set(storageKey, JSON.stringify(item))
                            }
                        }
                    }catch (e){
                        onErrorRef.current?.(e)
                        setloading(false)
                        setSuggestions([])
                    }
                }else{
                    setloading(false)
                    setSuggestions([])
                }
            }
            if (triggerSearch.current){

                const cached = cacheEnabled ? readCache(storageKey) : null;
                if(cached){
                    if(cached.expiry > Date.now()){
                        fetchId.current++;
                        setloading(false)
                        setSuggestions(cached.value)
                    }else{
                        safeStorage.remove(storageKey)
                        fetchData()
                    }
                }else{
                    fetchData()
                }
                sethighlightIndex(-1)
            }
        }
        getData()

    },[debouncedValue, expireTime, cacheKey])

    const handleChange = (e:ChangeEvent<HTMLInputElement>)=>{
        //不能在这里 trim，否则受控回写会吃掉用户正在输入的空格，词组永远打不出来
        const value= e.target.value;
        setInputValue(value)
        onChange?.(value)
          
        intialInputvalue.current=value
        triggerSearch.current=true
    };

    const handleSelect = (item:DataSourceType) => {
        setInputValue(item.value)
        intialInputvalue.current=item.value
        setSuggestions([]);
        onSelect?.(item);
        
        triggerSearch.current=false
    }
    const handleUpDown = (item:DataSourceType) => {
        setInputValue(item.value)
        triggerSearch.current=false
    }
    const handleArrowDown = () => {
        if(highlightIndex+1>suggestions.length-1){
            sethighlightIndex(-1)
            
            setInputValue(intialInputvalue.current);
            triggerSearch.current=false
            
        }else{
            sethighlightIndex(highlightIndex+1)
            if(suggestions[highlightIndex+1])handleUpDown(suggestions[highlightIndex+1])
        }
    }
    const handleArrowUp = () => {
        if(highlightIndex-1===-1){
            sethighlightIndex(highlightIndex-1)
            setInputValue(intialInputvalue.current);
            triggerSearch.current=false
        }else if(highlightIndex-1<-1){
            sethighlightIndex(suggestions.length-1)
            if(suggestions[suggestions.length-1])handleUpDown(suggestions[suggestions.length-1])
        }else{
            sethighlightIndex(highlightIndex-1)
            handleUpDown(suggestions[highlightIndex-1])
        }
    }
    const handleKeyDown = (e:React.KeyboardEvent<HTMLInputElement>) => {
         switch(e.key){
            case 'Enter':
                if (suggestions[highlightIndex]){
                    handleSelect(suggestions[highlightIndex])
                    onEnterDown?.(suggestions[highlightIndex])
                }else{
                    onEnterDown?.({value:intialInputvalue.current})
                }
                break
            case 'ArrowDown':
                handleArrowDown()
                break
            case 'ArrowUp':
                handleArrowUp()
                break
            case 'Escape':
                setisFocus(false)
                break
            default:
                break
         }
    }
    const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
        setisFocus(true)
    }
    const generateDropdown = () => {
        return (
            <ul className="viking-suggestion-list" role="listbox" id={listboxId}>
                {suggestions.map((item,index)=>{
                    const cnames= classNames('suggestion-item',{
                        'item-highlighted':index===highlightIndex
                    })
                    return (
                        <li key={index}
                            onClick={()=>handleSelect(item)}
                            className={cnames}
                            role="option"
                            id={optionId(index)}
                            aria-selected={index===highlightIndex}
                        >
                        {renderOption ? renderOption(item) : item.value}
                        </li>
                    )
                }
                )}
            </ul>
        )
    };
    const showSuggestions = isFocus && suggestions.length > 0;
    return (
        <div className='viking-auto-complete' style={style} ref={componentRef}>
            <Input 
                value={inputValue} 
                onChange={handleChange}
                {...restprops}
                onKeyDown={handleKeyDown} 
                onClick={handleClick}
                aria-expanded={showSuggestions}
                aria-autocomplete="list"
                aria-controls={showSuggestions ? listboxId : undefined}
                aria-activedescendant={highlightIndex >= 0 ? optionId(highlightIndex) : undefined}
                role="combobox"
            />
            {isFocus && loading && <ul><Icon icon="spinner" spin></Icon>loading...</ul>}
            {showSuggestions && generateDropdown()}
        </div>
    )
}

export default AutoComplete
