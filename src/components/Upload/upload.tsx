import { ChangeEvent, FC, ReactNode, useRef, useState } from "react";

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
  const FileRecord = useRef(new Set<string>());
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const request = customRequest || defaultRequest;

  const handleClick = () => {
    fileInput.current?.click();
  };

  const uploadFiles = (files: FileList) => {
    if (maxnum && files.length > maxnum) {
      onExceed?.(`文件数量不能超过${maxnum}`);
      return;
    }

    let concurrency = 0;
    const queue: Array<[() => void, string]> = [];

    function askTask(task: [() => Promise<any>, string]) {
      const executeRequest = () => {
        concurrency++;
        task[0]().then(() => {
          concurrency--;
          nextTask();
        });
      };
      if (concurrency < limit) {
        executeRequest();
      } else {
        queue.push([executeRequest, task[1]]);
      }
    }

    function nextTask() {
      if (concurrency < limit && queue.length > 0) {
        while (queue.length > 0) {
          const [task, fileName] = queue.shift()!;
          if (FileRecord.current.has(fileName)) {
            task();
            break;
          }
        }
      }
    }

    let uidCounter = 0;

    function dealFile(file: File): UploadFile {
      const _file: UploadFile = {
        uid: `upload-file-${Date.now()}-${uidCounter++}`,
        size: file.size,
        name: file.name,
        percent: 0,
        status: "ready",
        raw: file,
      };
      setFileList((prevList) => {
        let isSame = false;
        for (let i = 0; i < prevList.length; i++) {
          if (prevList[i].name === _file.name) {
            prevList[i] = _file;
            isSame = true;
          }
        }
        if (isSame) return [...prevList];
        return [_file, ...prevList];
      });
      return _file;
    }

    const post = (_file: UploadFile, tryNums: number): Promise<string> => {
      return new Promise((resolve) => {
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
            resolve("success");
          },
          onError: (err) => {
            if (tryNums < failednums) {
              const newFile = dealFile(_file.raw!);
              askTask([() => post(newFile, tryNums + 1), _file.name]);
            }
            updateFileList(_file, { status: "error", error: err });
            _file.status = "error";
            _file.error = err;
            onError?.(err, _file);
            onChange?.(_file);
            resolve("failed");
          },
        });

        abortRecord.current[_file.uid] = requestReturn;
      });
    };

    const postFiles = Array.from(files);
    postFiles.forEach((file) => {
      if (maxsize && file.size > maxsize * 1024 * 1024) {
        onExceed?.(`文件大小不能超过${maxsize}Mb`);
        return;
      }

      FileRecord.current.add(file.name);
      if (!beforeUpload) {
        const _file = dealFile(file);
        askTask([() => post(_file, 0), file.name]);
      } else {
        const result = beforeUpload(file);
        if (result && result instanceof Promise) {
          result.then(() => {
            const _file = dealFile(file);
            askTask([() => post(_file, 0), file.name]);
          });
        } else if (result) {
          const _file = dealFile(file);
          askTask([() => post(_file, 0), file.name]);
        }
      }
    });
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
    abortRecord.current[file.uid]?.abort();
    delete abortRecord.current[file.uid];
    FileRecord.current.delete(file.name);
    onRemove?.(file);
  };

  return (
    <div className="viking-upload-component">
      {drag ? (
        <Dragger
          style={styleDrag}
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
