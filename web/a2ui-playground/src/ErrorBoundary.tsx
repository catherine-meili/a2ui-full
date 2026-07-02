import React from 'react';
import { Button, Typography } from 'antd';

const { Paragraph, Text } = Typography;

export interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[a2ui-playground] render error', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ error: null });
  };

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: 24,
            maxWidth: 560,
            margin: '40px auto',
            border: '1px solid #ffccc7',
            borderRadius: 8,
            background: '#fff2f0',
          }}
        >
          <Text strong style={{ fontSize: 16 }}>
            预览渲染出错
          </Text>
          <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 16 }}>
            {this.state.error.message}
          </Paragraph>
          <Button type="primary" onClick={this.handleRetry}>
            重试
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
