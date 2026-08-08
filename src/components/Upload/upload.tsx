import { ChangeEvent, FC, ReactNode, useEffect, useRef, useState } from "react";

import UploadList from "../Upload/uploadList";
import Button from "../Button/button";
import Dragger from "./dragger";

export interface UploadFile {
  uid: string;
  size: number;
  name: string;
  status?: "ready" | "error" | "success" | "uploading";
  raw?: File;
  response?: any;
  percent?: number;
  error?: any;
}

export interface UploadRequestOptions {
  action: string;
  file: File;
  filename: string;
  headers?: Record<string, string>;
  data?: Record<string, string | Blob>;
  withCredentials?: boolean;
  onProgress: (percent: number) => void;
  onSuccess: (response: any) => void;
  onError: (error: any) => void;
}

export interface UploadRequestReturn {
  abort: () => void;
}

interface UploadTask {
  uid: string;
  run: () => Promise<void>;
}

const isFile = (value: unknown): value is File =>
  typeof File !== "undefined" && value instanceof File;

/**
 * 按 accept 规则过滤文件。
 * 原生 <input accept> 只约束文件选择框，拖拽进来的文件完全不受它限制，
 * 所以这里自己实现一遍，两条路径统一走同样的校验。
 */
const matchAccept = (file: File, accept?: string): boolean => {
  if (!accept) return true;
  const rules = accept
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!rules.length) return true;
  return rules.some((rule) => {
    if (rule.startsWith(".")) {
      return file.name.toLowerCase().endsWith(rule.toLowerCase());
    }
    if (rule.endsWith("/*")) {
      return file.type.startsWith(rule.slice(0, -1));
    }
    return file.type === rule;
  });
};

export interface UploadProps {
  action: string;
  beforeUpload?: (file: File) => boolean | Promise<File>;
  customRequest?: (options: UploadRequestOptions) => UploadRequestReturn;
  onprogress?: (percentage: number, file: UploadFile) => void;
  onSuccess?: (data: any, file: UploadFile) => void;
  onError?: (err: any, file: UploadFile) => void;
  onChange?: (file: UploadFile) => void;
  onRemove?: (file: UploadFile) => void;
  onExceed?: (message: string) => void;
  headers?: Record<string, string>;
  name?: string;
  data?: Record<string, string | Blob>;
  withCredentials?: boolean;
  accept?: string;
  multiple?: boolean;
  children?: ReactNode;
  drag?: boolean;
  maxsize?: number;
  maxnum?: number;
  failednums?: number;
  styleDrag?: React.CSSProperties;
  styleButton?: React.CSSProperties;
  styleUploadList?: React.CSSProperties;
  limit?: number;
}

function defaultRequest(options: UploadRequestOptions): UploadRequestReturn {
  const { action, file, filename, headers, data, withCredentials, onProgress, onSuccess, onError } = options;

  const formData = new FormData();
  formData.append(filename, file);
  if (data) {
    Object.keys(data).forEach((key) => formData.append(key, data[key]));
  }

  const xhr = new XMLHttpRequest();

  xhr.upload.addEventListener("progress", (e) => {
    if (e.lengthComputable) {
      const percent = Math.floor((e.loaded * 100) / e.total);
      onProgress(percent);
    }
  });

  xhr.addEventListener("load", () => {
    if (xhr.status >= 200 && xhr.status < 300) {
      let response: any;
      try {
        response = JSON.parse(xhr.responseText);
      } catch {
        response = xhr.responseText;
      }
      onSuccess(response);
    } else {
      onError(new Error(`Upload failed with status ${xhr.status}`));
    }
  });

  xhr.addEventListener("error", () => {
    onError(new Error("Upload failed due to network error"));
  });

  xhr.addEventListener("abort", () => {
    // silently handle abort
  });

  xhr.open("POST", action, true);

  if (headers) {
    Object.keys(headers).forEach((key) => {
      xhr.setRequestHeader(key, headers[key]);
    });
  }

  if (withCredentials) {
    xhr.withCredentials = true;
  }

  xhr.send(formData);

  return {
    abort: () => xhr.abort(),
  };
}

export const Upload: FC<UploadProps> = (props) => {
  const {
    action,
    beforeUpload,
    customRequest,
    onprogress,
    onSuccess,
    onError,
    onChange,
    onRemove,
    onExceed,
    name = "file",
    headers,
    data,
    withCredentials,
    accept,
    multiple,
    children,
    drag,
    maxsize,
    maxnum,
    styleButton,
    styleDrag,
    styleUploadList,
    failednums = 0,
    limit = Infinity,
  } = props;

  const fileInput = useRef<HTMLInputElement>(null);
  const abortRecord = useRef<Record<string, UploadRequestReturn>>({});
  //uid -> 结算函数。abort 本身不会触发 onSuccess/onError（内置实现如此，自定义实现
  //也未必会），不主动结算的话这个 Promise 永远悬着，并发名额收不回来，队列直接卡死。
  const pendingSettle = useRef<Record<string, () => void>>({});
  //已被移除的文件（按 uid 记，不能按文件名 —— 同名文件会互相干扰）
  const removedUids = useRef(new Set<string>());
  //列表中的文件数，用于 maxnum 的累计校验。state 是异步的，同一批里数不准
  const activeCount = useRef(0);
  const uidCounter = useRef(0);
  //并发队列提到组件级，这样 limit 是整个组件的上限，而不是每批一份
  const concurrency = useRef(0);
  const queue = useRef<UploadTask[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const request = customRequest || defaultRequest;

  const handleClick = () => {
    fileInput.current?.click();
  };

  const updateFileList = (
    updateFile: UploadFile,
    uploadobj: Partial<UploadFile>
  ) => {
    setFileList((prevList) => {
      return prevList.map((file) =>
        file.uid === updateFile.uid ? { ...file, ...uploadobj } : file
      );
    });
  };

  const pump = () => {
    while (concurrency.current < limit && queue.current.length > 0) {
      const next = queue.current.shift()!;
      if (removedUids.current.has(next.uid)) {
        //已被移除的跳过；标记用完即弃，避免这个集合无限增长
        removedUids.current.delete(next.uid);
        continue;
      }
      void execute(next);
    }
    //队列排空且没有进行中的任务时，残留的标记不再有意义
    if (queue.current.length === 0 && concurrency.current === 0) {
      removedUids.current.clear();
    }
  };

  const execute = async (task: UploadTask) => {
    concurrency.current++; //在第一个 await 之前同步自增，pump 的循环条件才准
    try {
      await task.run();
    } catch {
      //兜底：run 内部已经把失败落到 onError 上了，这里只保证计数一定会回落。
      //原实现少了这个 catch，自定义 request 一抛错就会让队列永久卡死。
    } finally {
      concurrency.current--;
      pump();
    }
  };

  const schedule = (task: UploadTask) => {
    queue.current.push(task);
    pump();
  };

  const createFile = (file: File): UploadFile => {
    const _file: UploadFile = {
      uid: `upload-file-${Date.now()}-${uidCounter.current++}`,
      size: file.size,
      name: file.name,
      percent: 0,
      status: "ready",
      raw: file,
    };
    activeCount.current++;
    //始终追加新条目：原实现按文件名覆盖，会让两个同名文件只剩一条
    setFileList((prevList) => [_file, ...prevList]);
    return _file;
  };

  const post = (_file: UploadFile, tryNums: number): Promise<void> => {
    return new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        delete abortRecord.current[_file.uid]; //成功/失败后都要清掉，否则一直握着 XHR
        delete pendingSettle.current[_file.uid];
        resolve();
      };
      pendingSettle.current[_file.uid] = done;

      const handleError = (err: any) => {
        //已被用户移除的文件不再重试，也不该再触发 onError
        if (removedUids.current.has(_file.uid)) {
          done();
          return;
        }
        if (tryNums < failednums) {
          //还有重试机会：不落 error 状态、也不触发 onError，避免 UI 闪错和回调重复
          updateFileList(_file, { status: "ready", percent: 0 });
          done();
          schedule({ uid: _file.uid, run: () => post(_file, tryNums + 1) });
          return;
        }
        updateFileList(_file, { status: "error", error: err });
        _file.status = "error";
        _file.error = err;
        onError?.(err, _file);
        onChange?.(_file);
        done();
      };

      try {
        const requestReturn = request({
          action,
          file: _file.raw!,
          filename: name || "file",
          headers,
          data,
          withCredentials,
          onProgress: (percent) => {
            if (percent < 100) {
              updateFileList(_file, { percent, status: "uploading" });
              _file.status = "uploading";
              _file.percent = percent;
              onprogress?.(percent, _file);
            }
          },
          onSuccess: (response) => {
            updateFileList(_file, { status: "success", response });
            _file.status = "success";
            _file.response = response;
            onSuccess?.(response, _file);
            onChange?.(_file);
            done();
          },
          onError: handleError,
        });
        abortRecord.current[_file.uid] = requestReturn;
      } catch (err) {
        //自定义 request 同步抛错，同样按失败处理，不能让这个 Promise 永远悬着
        handleError(err);
      }
    });
  };

  const start = (file: File) => {
    const _file = createFile(file);
    schedule({ uid: _file.uid, run: () => post(_file, 0) });
  };

  const uploadFiles = (files: FileList) => {
    let postFiles = Array.from(files);

    //拖拽路径不经过 <input>，accept / multiple 得在这里自己兜住
    postFiles = postFiles.filter((file) => matchAccept(file, accept));
    if (!multiple) postFiles = postFiles.slice(0, 1);
    if (!postFiles.length) return;

    //大小校验必须排在数量校验之前：否则那些注定会被刷掉的超大文件也会占用 maxnum 配额，
    //导致本来放得下的文件被整批误拒
    if (maxsize) {
      const limitBytes = maxsize * 1024 * 1024;
      const accepted: File[] = [];
      postFiles.forEach((file) => {
        if (file.size > limitBytes) onExceed?.(`文件大小不能超过${maxsize}Mb`);
        else accepted.push(file);
      });
      postFiles = accepted;
      if (!postFiles.length) return;
    }

    //按列表累计校验，而不是只看当前这一批
    if (maxnum && activeCount.current + postFiles.length > maxnum) {
      onExceed?.(`文件数量不能超过${maxnum}`);
      return;
    }

    postFiles.forEach((file) => {
      if (!beforeUpload) {
        start(file);
        return;
      }

      const result = beforeUpload(file);
      if (result && result instanceof Promise) {
        result
          //采用 beforeUpload 返回的文件（压缩、改名等场景）；原实现丢掉了这个结果
          .then((processed) => start(isFile(processed) ? processed : file))
          .catch(() => {
            /* reject 表示放弃这个文件，静默跳过即可 */
          });
      } else if (result) {
        start(file);
      }
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      uploadFiles(files);
      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  };

  const handleRemove = (file: UploadFile) => {
    setFileList((prevList) => {
      return prevList.filter((item) => item.uid !== file.uid);
    });
    activeCount.current = Math.max(0, activeCount.current - 1);
    removedUids.current.add(file.uid); //按 uid 标记，同名文件不会互相牵连
    abortRecord.current[file.uid]?.abort();
    delete abortRecord.current[file.uid];
    //abort 不会回调 onSuccess/onError，必须自己结算，否则并发名额收不回来
    pendingSettle.current[file.uid]?.();
    onRemove?.(file);
  };

  //卸载时收尾：中止所有进行中的请求并清空队列，避免请求空跑、回调打到已卸载的组件上
  useEffect(() => {
    const aborts = abortRecord.current;
    const settles = pendingSettle.current;
    const pending = queue.current;
    return () => {
      Object.keys(aborts).forEach((uid) => {
        aborts[uid]?.abort();
        delete aborts[uid];
      });
      Object.keys(settles).forEach((uid) => {
        settles[uid]?.();
      });
      pending.length = 0;
    };
  }, []);

  return (
    <div className="viking-upload-component">
      {drag ? (
        <Dragger
          style={styleDrag}
          accept={accept}
          multiple={multiple}
          onFile={(files) => {
            uploadFiles(files);
          }}
        >
          {children}
        </Dragger>
      ) : (
        <Button btnType="default" onClick={handleClick} style={styleButton}>
          {children}
        </Button>
      )}
      <input
        type="file"
        className="viking-file-input"
        style={{ display: "none" }}
        ref={fileInput}
        onChange={handleFileChange}
        accept={accept}
        multiple={multiple}
      />
      <UploadList
        style={styleUploadList}
        fileList={fileList}
        onRemove={handleRemove}
      />
    </div>
  );
};

export default Upload;
